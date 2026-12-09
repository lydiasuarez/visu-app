"""Validación de nombres científicos contra la API de especies de GBIF.

En el examen VISU no se admite ninguna falta de ortografía, así que cada nombre del
material de estudio se contrasta con el GBIF Backbone Taxonomy. El resultado es siempre
una *propuesta* para un revisor humano: nunca se sustituye un nombre en silencio.

Elección de endpoint
--------------------
Se usa ``GET /v1/species/match`` (con ``verbose=true``) y no ``/v2/species/match``:

* Comprobado en vivo: v2 se comporta igual que v1 en los casos difíciles (p. ej.
  ``Shistosoma haematobium`` devuelve también HIGHERRANK → Animalia, con la corrección
  correcta sólo entre las alternativas), por lo que no aporta mejor coincidencia.
* v1 devuelve la clasificación en campos planos (kingdom, phylum, class...), es la API
  estable y documentada; v2 cambia la estructura (``usage``/``classification``/
  ``diagnostics``) y sigue evolucionando.
* La única ventaja de v2 (incluye ``acceptedUsage`` en línea) se suple con una petición
  extra a ``/v1/species/{key}``, que además queda en caché.

Estrategia para erratas en el género (HIGHERRANK/NONE): primero se examinan las
alternativas de ``match``; si no hay ninguna aprovechable se busca el epíteto con
``/v1/species/search`` (rango SPECIES, Backbone) y se filtran los resultados cuyo género
se parezca al escrito. ``/v1/species/suggest`` no sirve aquí porque sólo busca por
prefijo (``Shistosoma`` no devuelve nada).
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import re
import sys
import time
from pathlib import Path
from typing import Any, Literal

import httpx
from pydantic import BaseModel, Field

API = "https://api.gbif.org/v1"
BACKBONE_KEY = "d7dddbf4-2cf0-4f39-9b2a-bb099caae36c"
USER_AGENT = "visu-importer/0.1"
DEFAULT_CACHE = Path(__file__).resolve().parents[2] / "cache" / "gbif.json"

Status = Literal["ok", "corrected", "synonym", "genus_only", "not_found", "ambiguous"]

TAXONOMY_RANKS = ("kingdom", "phylum", "class", "order", "family", "genus")
SYNONYM_STATUSES = {"SYNONYM", "HOMOTYPIC_SYNONYM", "HETEROTYPIC_SYNONYM", "PROPARTE_SYNONYM"}
USABLE_STATUSES = {"ACCEPTED", "DOUBTFUL"} | SYNONYM_STATUSES
# Similitud mínima (difflib) para aceptar una alternativa como corrección de errata.
MIN_SIMILARITY = 0.85
# Diferencia de similitud por debajo de la cual dos candidatos se consideran empatados.
TIE_MARGIN = 0.02


class NameValidation(BaseModel):
    """Resultado de validar un nombre científico frente a GBIF."""

    input_name: str
    cleaned_name: str
    status: Status
    proposed_name: str | None = None
    genus: str | None = None
    specific_epithet: str | None = None
    rank: str | None = None
    gbif_key: int | None = None
    accepted_key: int | None = None
    taxonomy: dict[str, str | None] = Field(default_factory=dict)
    confidence: int | None = None
    match_type: str | None = None
    alternatives: list[str] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)


# ---------------------------------------------------------------------------
# Limpieza de nombres
# ---------------------------------------------------------------------------

_PARENS = re.compile(r"\([^)]*\)")
_GENUS_ONLY_MARK = re.compile(r"\s+(spp?|sp\.|spp\.)\s*$", re.IGNORECASE)
_QUALIFIERS = re.compile(r"\b(cf|aff)\.\s*", re.IGNORECASE)


def clean_name(raw: str) -> tuple[str, bool, list[str]]:
    """Normaliza un nombre del material.

    Devuelve ``(nombre_limpio, solo_genero, notas)``. Elimina subgéneros u otros textos
    entre paréntesis, calificadores (cf., aff.), espacios sobrantes y el sufijo "sp.";
    ajusta mayúsculas (Género con inicial mayúscula, epíteto en minúscula).
    """
    notes: list[str] = []
    text = " ".join(raw.replace(" ", " ").split())
    original = text

    if _PARENS.search(text):
        removed = ", ".join(m.group(0) for m in _PARENS.finditer(text))
        text = " ".join(_PARENS.sub(" ", text).split())
        notes.append(f"Eliminado texto entre paréntesis (subgénero/autoría): {removed}")

    if _QUALIFIERS.search(text):
        text = " ".join(_QUALIFIERS.sub(" ", text).split())
        notes.append("Eliminado calificador 'cf.'/'aff.'")

    genus_only = False
    if _GENUS_ONLY_MARK.search(text):
        text = _GENUS_ONLY_MARK.sub("", text).strip()
        genus_only = True
        notes.append("Indicado sólo el género ('sp.')")

    tokens = text.split()
    if len(tokens) == 1:
        genus_only = True
    elif len(tokens) > 2:
        # Posible subespecie o autoría sin paréntesis: se conserva sólo el binomio.
        extra = " ".join(tokens[2:])
        tokens = tokens[:2]
        notes.append(f"Ignorado texto adicional tras el binomio: '{extra}'")

    if tokens:
        fixed = [tokens[0][:1].upper() + tokens[0][1:].lower()] + [t.lower() for t in tokens[1:]]
        if fixed != tokens:
            notes.append("Corregidas mayúsculas/minúsculas")
        tokens = fixed

    cleaned = " ".join(tokens)
    if cleaned != original and not notes:
        notes.append("Normalizados espacios")
    return cleaned, genus_only, notes


def _similarity(a: str, b: str) -> float:
    return difflib.SequenceMatcher(None, a.lower(), b.lower()).ratio()


def _diff_note(written: str, proposed: str) -> str:
    """Describe la errata palabra a palabra: 'Shistosoma' → 'Schistosoma'."""
    w, p = written.split(), proposed.split()
    if len(w) == len(p):
        pairs = [f"'{a}' → '{b}'" for a, b in zip(w, p, strict=True) if a != b]
        if pairs:
            return "Errata probable: " + ", ".join(pairs)
    return f"Errata probable: '{written}' → '{proposed}'"


# ---------------------------------------------------------------------------
# Cliente HTTP con caché
# ---------------------------------------------------------------------------


class GbifClient:
    """Cliente educado para GBIF: caché JSON, peticiones secuenciales, pausa y reintento."""

    def __init__(
        self,
        cache_path: Path | str | None = DEFAULT_CACHE,
        transport: httpx.BaseTransport | None = None,
        sleep: float = 0.2,
        timeout: float = 20.0,
    ) -> None:
        self.cache_path = Path(cache_path) if cache_path else None
        self.sleep = sleep
        self.http = httpx.Client(
            base_url=API,
            transport=transport,
            timeout=timeout,
            headers={"User-Agent": USER_AGENT, "Accept": "application/json"},
        )
        self._cache: dict[str, Any] = {}
        if self.cache_path and self.cache_path.exists():
            try:
                self._cache = json.loads(self.cache_path.read_text(encoding="utf-8"))
            except json.JSONDecodeError:
                self._cache = {}

    @staticmethod
    def _key(path: str, params: dict[str, Any]) -> str:
        query = "&".join(f"{k}={params[k]}" for k in sorted(params) if params[k] is not None)
        return f"{path}?{query}"

    def _save(self) -> None:
        if not self.cache_path:
            return
        self.cache_path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.cache_path.with_suffix(".tmp")
        tmp.write_text(
            json.dumps(self._cache, ensure_ascii=False, indent=1, sort_keys=True), encoding="utf-8"
        )
        tmp.replace(self.cache_path)

    def get(self, path: str, **params: Any) -> Any:
        params = {k: v for k, v in params.items() if v is not None}
        key = self._key(path, params)
        if key in self._cache:
            return self._cache[key]
        last_exc: Exception | None = None
        for attempt in range(2):  # un intento + un reintento
            try:
                resp = self.http.get(path, params=params)
                if resp.status_code == 404:
                    data = None
                else:
                    resp.raise_for_status()
                    data = resp.json()
                break
            except (httpx.HTTPError, ValueError) as exc:
                last_exc = exc
                if attempt == 0:
                    time.sleep(max(self.sleep, 1.0) if self.sleep else 0)
        else:
            raise RuntimeError(f"Fallo consultando GBIF ({key}): {last_exc}") from last_exc
        if self.sleep:
            time.sleep(self.sleep)
        self._cache[key] = data
        self._save()
        return data

    # Atajos de la API
    def match(self, name: str, kingdom: str | None) -> dict[str, Any]:
        return self.get("/species/match", name=name, kingdom=kingdom, verbose="true") or {}

    def species(self, key: int) -> dict[str, Any] | None:
        return self.get(f"/species/{key}")

    def search_epithet(self, epithet: str) -> list[dict[str, Any]]:
        data = self.get(
            "/species/search", q=epithet, rank="SPECIES", datasetKey=BACKBONE_KEY, limit=50
        )
        return (data or {}).get("results", [])


_default_client: GbifClient | None = None


def _get_default_client() -> GbifClient:
    global _default_client
    if _default_client is None:
        cache = os.environ.get("VISU_GBIF_CACHE") or DEFAULT_CACHE
        _default_client = GbifClient(cache_path=cache)
    return _default_client


# ---------------------------------------------------------------------------
# Lógica de validación
# ---------------------------------------------------------------------------


def _record_status(rec: dict[str, Any]) -> str | None:
    """Estado taxonómico normalizado (match usa 'status'; /species usa 'taxonomicStatus')."""
    return rec.get("status") or rec.get("taxonomicStatus")


def _record_key(rec: dict[str, Any]) -> int | None:
    return rec.get("usageKey") or rec.get("key")


def _taxonomy(rec: dict[str, Any]) -> dict[str, str | None]:
    return {r: rec.get(r) for r in TAXONOMY_RANKS}


def _pick_candidate(
    cleaned: str, candidates: list[dict[str, Any]], rank: str, kingdom: str | None
) -> tuple[dict[str, Any] | None, list[dict[str, Any]]]:
    """Elige el candidato más parecido al nombre escrito.

    Devuelve ``(elegido, empatados)``: si hay varios candidatos igual de parecidos con
    nombres distintos, ``elegido`` es None y ``empatados`` contiene los empatados.
    """
    scored: list[tuple[float, dict[str, Any]]] = []
    seen: set[str] = set()
    for c in candidates:
        name = c.get("canonicalName")
        if not name or c.get("rank") != rank or _record_status(c) not in USABLE_STATUSES:
            continue
        if kingdom and c.get("kingdom") and c["kingdom"] != kingdom:
            continue
        if name in seen:
            continue
        seen.add(name)
        scored.append((_similarity(cleaned, name), c))
    scored = [s for s in scored if s[0] >= MIN_SIMILARITY]
    if not scored:
        return None, []
    # Mayor similitud primero; a igualdad, preferir ACCEPTED sobre DOUBTFUL/sinónimos.
    scored.sort(key=lambda s: (-s[0], _record_status(s[1]) != "ACCEPTED"))
    best_sim = scored[0][0]
    tied = [c for sim, c in scored if best_sim - sim < TIE_MARGIN]
    accepted_tied = [c for c in tied if _record_status(c) == "ACCEPTED"]
    if len(accepted_tied) > 1:
        return None, accepted_tied
    return scored[0][1], []


def _epithet_fallback(
    client: GbifClient, cleaned: str, kingdom: str | None
) -> tuple[dict[str, Any] | None, list[dict[str, Any]]]:
    """Busca el epíteto específico y filtra por parecido del binomio completo."""
    epithet = cleaned.split()[1]
    results = client.search_epithet(epithet)
    cands = []
    for r in results:
        r = dict(r)
        r.setdefault("status", r.get("taxonomicStatus"))
        r.setdefault("usageKey", r.get("nubKey") or r.get("key"))
        cands.append(r)
    return _pick_candidate(cleaned, cands, "SPECIES", kingdom)


def validate_name(
    name: str, kingdom: str | None = "Animalia", client: GbifClient | None = None
) -> NameValidation:
    """Valida un nombre científico y devuelve una propuesta para revisión humana."""
    client = client or _get_default_client()
    cleaned, genus_only, notes = clean_name(name)
    result = NameValidation(input_name=name, cleaned_name=cleaned, status="not_found", notes=notes)

    if not cleaned:
        result.notes.append("Nombre vacío tras la limpieza")
        return result

    m = client.match(cleaned, kingdom)
    alts_raw: list[dict[str, Any]] = m.get("alternatives", []) or []
    result.match_type = m.get("matchType")
    result.confidence = m.get("confidence")
    target_rank = "GENUS" if genus_only else "SPECIES"
    result.alternatives = [
        a["canonicalName"]
        for a in alts_raw
        if a.get("canonicalName") and a.get("rank") == target_rank
    ][:5]

    chosen: dict[str, Any] | None = None
    via = "match"
    main_ok = (
        m.get("matchType") in {"EXACT", "FUZZY"}
        and m.get("rank") == target_rank
        and _record_status(m) in USABLE_STATUSES
    )
    if main_ok:
        chosen = m
    else:
        if m.get("matchType") == "NONE" and m.get("note"):
            result.notes.append(f"GBIF: {m['note']}")
        chosen, tied = _pick_candidate(cleaned, alts_raw, target_rank, kingdom)
        via = "alternativas"
        if chosen is None and not tied and not genus_only:
            chosen, tied = _epithet_fallback(client, cleaned, kingdom)
            via = "búsqueda por epíteto"
        if tied:
            result.status = "ambiguous"
            result.alternatives = [t["canonicalName"] for t in tied][:5]
            result.notes.append(
                "Varios candidatos igual de plausibles: " + ", ".join(result.alternatives)
            )
            return result
        if chosen is not None:
            result.match_type = f"{chosen.get('matchType') or 'SEARCH'} ({via})"
            result.notes.append(
                f"GBIF no encontró coincidencia directa ({m.get('matchType')}); "
                f"candidato obtenido de {via}"
            )

    if chosen is None:
        # Binomio cuyo género sí existe pero el epíteto no: se informa del género.
        if not genus_only and m.get("rank") == "GENUS" and m.get("matchType") in {"EXACT", "FUZZY"}:
            result.status = "genus_only"
            result.genus = m.get("canonicalName")
            result.rank = "GENUS"
            result.gbif_key = _record_key(m)
            result.taxonomy = _taxonomy(m)
            result.notes.append(
                f"Género '{result.genus}' válido, pero el epíteto "
                f"'{cleaned.split()[1]}' no se encontró en GBIF"
            )
            return result
        result.notes.append("No se encontró ningún nombre aceptable en GBIF")
        return result

    canonical = chosen["canonicalName"]
    key = _record_key(chosen)
    status = _record_status(chosen)
    result.gbif_key = key
    result.rank = chosen.get("rank")
    result.taxonomy = _taxonomy(chosen)
    if chosen is not m:
        result.confidence = None  # la confianza de GBIF para alternativas no es comparable
    corrected = canonical != cleaned
    if corrected:
        result.notes.append(_diff_note(cleaned, canonical))

    if kingdom and chosen.get("kingdom") and chosen["kingdom"] != kingdom:
        result.notes.append(f"Atención: el reino en GBIF es {chosen['kingdom']}, no {kingdom}")

    # --- Sólo género ---------------------------------------------------------
    if genus_only:
        result.genus = canonical
        if status in SYNONYM_STATUSES:
            acc = _fetch_accepted(client, chosen)
            if acc:
                result.accepted_key = _record_key(acc)
                result.notes.append(
                    f"El género '{canonical}' es sinónimo; aceptado: '{acc.get('canonicalName')}'"
                )
                result.genus = acc.get("canonicalName")
                result.taxonomy = _taxonomy(acc)
        result.status = "genus_only"
        result.notes.append("Género válido en GBIF; falta el epíteto específico")
        return result

    # --- Especie -------------------------------------------------------------
    proposed = canonical
    if status in SYNONYM_STATUSES:
        acc = _fetch_accepted(client, chosen)
        if acc and acc.get("canonicalName"):
            proposed = acc["canonicalName"]
            result.accepted_key = _record_key(acc)
            result.taxonomy = _taxonomy(acc)
            result.rank = acc.get("rank") or result.rank
            result.notes.append(
                f"'{canonical}' es sinónimo en GBIF; nombre aceptado propuesto: '{proposed}'"
            )
            result.status = "synonym"
        else:
            result.status = "ambiguous"
            result.notes.append(f"'{canonical}' es sinónimo pero no se pudo obtener el aceptado")
    elif status == "DOUBTFUL":
        result.status = "ambiguous"
        result.notes.append(f"GBIF marca '{canonical}' como DOUBTFUL (dudoso); revisar")
    elif corrected or m.get("matchType") != "EXACT" or chosen is not m:
        result.status = "corrected"
    else:
        result.status = "ok"
        result.accepted_key = key

    result.proposed_name = proposed
    parts = proposed.split()
    result.genus = parts[0]
    result.specific_epithet = parts[1] if len(parts) > 1 else None
    return result


def _fetch_accepted(client: GbifClient, rec: dict[str, Any]) -> dict[str, Any] | None:
    acc_key = rec.get("acceptedUsageKey") or rec.get("acceptedKey")
    if not acc_key:
        return None
    acc = client.species(int(acc_key))
    if acc:
        acc = dict(acc)
        acc.setdefault("usageKey", acc.get("key"))
    return acc


# ---------------------------------------------------------------------------
# CLI
# ---------------------------------------------------------------------------


def _summary(results: list[NameValidation]) -> str:
    counts: dict[str, int] = {}
    for r in results:
        counts[r.status] = counts.get(r.status, 0) + 1
    order = ["ok", "corrected", "synonym", "genus_only", "ambiguous", "not_found"]
    parts = [f"{s}: {counts[s]}" for s in order if s in counts]
    return f"Resumen ({len(results)} nombres) — " + ", ".join(parts)


def _table(results: list[NameValidation]) -> str:
    rows = [("Entrada", "Estado", "Propuesta", "Notas")]
    for r in results:
        prop = r.proposed_name or (f"{r.genus} sp." if r.genus else "-")
        relevant = [
            n
            for n in r.notes
            if n.startswith(("Errata", "Atención", "GBIF marca", "Varios", "Género", "No se"))
            or "sinónimo" in n
        ]
        rows.append((r.input_name, r.status, prop, " | ".join(relevant)))
    widths = [max(len(row[i]) for row in rows) for i in range(3)]
    lines = []
    for i, row in enumerate(rows):
        lines.append("  ".join(row[j].ljust(widths[j]) for j in range(3)) + "  " + row[3])
        if i == 0:
            lines.append("  ".join("-" * w for w in widths) + "  " + "-" * 5)
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        prog="python -m visu_importer.gbif", description="Valida nombres científicos con GBIF"
    )
    parser.add_argument("--kingdom", default="Animalia", help="Reino de referencia ('' = ninguno)")
    sub = parser.add_subparsers(dest="cmd", required=True)
    p_val = sub.add_parser("validate", help="Valida las fichas de uno o varios JSON")
    p_val.add_argument("files", nargs="+", type=Path)
    p_val.add_argument("--out", type=Path, required=True)
    p_chk = sub.add_parser("check", help="Valida nombres sueltos y muestra una tabla")
    p_chk.add_argument("names", nargs="+")
    args = parser.parse_args(argv)
    kingdom = args.kingdom or None

    if args.cmd == "check":
        results = [validate_name(n, kingdom) for n in args.names]
        print(_table(results))
        print()
        print(_summary(results))
        return 0

    out: list[dict[str, Any]] = []
    results = []
    for f in args.files:
        fichas = json.loads(f.read_text(encoding="utf-8"))
        for ficha in fichas:
            r = validate_name(ficha["species_raw"], kingdom)
            results.append(r)
            out.append({"ficha_id": ficha["id"], **r.model_dump()})
    args.out.write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding="utf-8")
    print(_table(results))
    print()
    print(_summary(results))
    print(f"Escrito {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
