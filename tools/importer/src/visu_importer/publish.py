"""Publicación del catálogo: staging/ + review.json → catalog/.

Determinista e idempotente: con la misma entrada produce exactamente los mismos bytes.
Reescribe por completo lo que le pertenece en catalog/ (JSON, images/, schema/, PROBLEMAS.md)
y nunca toca confusions.json si ya existe (las confusiones se escriben a mano).

Uso:
    python -m visu_importer.publish --staging staging --catalog catalog [--dry-run]
"""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import re
import sys
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import imagehash
from PIL import Image as PILImage
from pydantic import BaseModel

from .models import (
    SCHEMA_VERSION,
    Answer,
    Catalog,
    Confusion,
    FichaReview,
    Image,
    Item,
    Region,
    ReviewFile,
    Source,
    Taxonomy,
    TaxonomyEs,
    Topic,
)
from .rules import NON_BLOCKING, decide_status

BLOCK = "animales"
BLOCK_NAME = "Animales"
DEFAULT_REGIONS = [Region(id="andalucia", name="Andalucía")]
JPEG_QUALITY = 82
MAX_SIDE = 1280
NEAR_DUP_DISTANCE = 6

# Archivos de catalog/ que pertenecen al publicador (se reescriben siempre).
OWNED_JSON = ("schema_version.json", "regions.json", "topics.json", "items.json", "images.json")
CONFUSIONS = "confusions.json"
REPORT_MD = "PROBLEMAS.md"


# ---------------------------------------------------------------- utilidades


def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s)


def _nfc_deep(obj: Any) -> Any:
    if isinstance(obj, str):
        return nfc(obj)
    if isinstance(obj, list):
        return [_nfc_deep(x) for x in obj]
    if isinstance(obj, dict):
        return {nfc(k) if isinstance(k, str) else k: _nfc_deep(v) for k, v in obj.items()}
    return obj


def slugify(s: str) -> str:
    """Slug ASCII: minúsculas, sin tildes, separado por guiones."""
    s = unicodedata.normalize("NFKD", s)
    s = "".join(c for c in s if not unicodedata.combining(c))
    s = s.encode("ascii", "ignore").decode("ascii").lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def _read_json(path: Path) -> Any:
    return _nfc_deep(json.loads(path.read_text(encoding="utf-8")))


def _dump_json(data: Any) -> bytes:
    return (json.dumps(data, ensure_ascii=False, indent=2) + "\n").encode("utf-8")


def _dump_models(models: list[BaseModel]) -> bytes:
    return _dump_json([m.model_dump(mode="json", by_alias=True) for m in models])


_ROMAN = {"I": 1, "V": 5, "X": 10, "L": 50, "C": 100}


def _roman_to_int(s: str) -> int | None:
    s = s.upper()
    if not s or any(c not in _ROMAN for c in s):
        return None
    total = 0
    for i, c in enumerate(s):
        v = _ROMAN[c]
        total += -v if i + 1 < len(s) and _ROMAN[s[i + 1]] > v else v
    return total


def split_answer(name: str) -> Answer:
    """Separa género y epíteto (epíteto None si no es un binomio exacto o es 'sp.')."""
    words = name.split()
    genus = words[0] if words else None
    epithet = words[1] if len(words) == 2 and words[1] != "sp." else None
    return Answer(name=name, genus=genus, epithet=epithet)


def doc_topic_from_source(source_file: str) -> tuple[str, str, int | None]:
    """'Visu. Animales II. Ctenóforos, ….pdf' → ('animales-ii', 'Animales II: Ctenóforos, …', 2)."""
    stem = nfc(Path(source_file).stem).strip()
    stem = re.sub(r"^visu\.?\s*", "", stem, flags=re.IGNORECASE)
    head, sep, rest = stem.partition(". ")
    head, rest = head.strip().rstrip("."), rest.strip().rstrip(".")
    name = f"{head}: {rest}" if sep and rest else head
    m = re.search(r"\b([IVXLC]+)$", head)
    number = _roman_to_int(m.group(1)) if m else None
    return slugify(head), name, number


# ---------------------------------------------------------------- informe


@dataclass
class PublishReport:
    exam: int = 0
    problem: int = 0
    discarded: list[str] = field(default_factory=list)  # ficha_id descartadas
    images: int = 0
    discarded_images: list[str] = field(default_factory=list)
    total_bytes: int = 0
    exact_duplicates: list[str] = field(default_factory=list)
    near_duplicates: list[str] = field(default_factory=list)
    errors: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)
    written: bool = False
    dry_run: bool = False

    @property
    def ok(self) -> bool:
        return not self.errors

    def summary(self) -> str:
        lines = [
            (f"Items: {self.exam + self.problem} (examen: {self.exam}, problemáticos: "
            f"{self.problem}, fichas descartadas: {len(self.discarded)})"),
            (f"Imágenes: {self.images} ({self.total_bytes / 1_000_000:.2f} MB), "
            f"descartadas por el revisor: {len(self.discarded_images)}"),
            (f"Duplicados exactos: {len(self.exact_duplicates)}; "
            f"casi duplicados (entre items distintos): {len(self.near_duplicates)}"),
        ]
        for d in self.discarded:
            lines.append(f"  descartada: {d}")
        for d in self.exact_duplicates:
            lines.append(f"  duplicado exacto: {d}")
        for d in self.near_duplicates:
            lines.append(f"  casi duplicado: {d}")
        for w in self.warnings:
            lines.append(f"AVISO: {w}")
        for e in self.errors:
            lines.append(f"ERROR: {e}")
        if self.errors:
            lines.append("No se ha escrito nada (catálogo inválido).")
        elif self.dry_run:
            lines.append("Simulación (--dry-run): no se ha escrito nada.")
        elif self.written:
            lines.append("Catálogo escrito.")
        return "\n".join(lines)


# ---------------------------------------------------------------- imágenes


def encode_image(data: bytes) -> tuple[bytes, int, int, str]:
    """Devuelve (jpeg, ancho, alto, phash). RGB, sin metadatos, progresivo, sin ampliar."""
    with PILImage.open(io.BytesIO(data)) as src:
        src.load()
        if src.mode in ("RGBA", "LA", "P"):
            rgba = src.convert("RGBA")
            img = PILImage.new("RGB", rgba.size, (255, 255, 255))
            img.paste(rgba, mask=rgba.getchannel("A"))
        else:
            img = src.convert("RGB")
    phash = str(imagehash.phash(img))
    if max(img.size) > MAX_SIDE:
        img.thumbnail((MAX_SIDE, MAX_SIDE), PILImage.Resampling.LANCZOS)
    # Imagen nueva sin info/EXIF/ICC.
    clean = PILImage.new("RGB", img.size)
    clean.paste(img)
    buf = io.BytesIO()
    clean.save(buf, format="JPEG", quality=JPEG_QUALITY, optimize=True, progressive=True)
    return buf.getvalue(), clean.width, clean.height, phash


# ---------------------------------------------------------------- carga de staging


# Filos que el temario escribe en latín: en la app van en español, como el resto.
# Clave sin tildes y en minúsculas: vale "Porifera", "PORIFERA" o "porifera ".
PHYLUM_ES = {"porifera": "Poríferos"}


def _key(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower().strip()


def phylum_es(name: str | None) -> str | None:
    """Nombre en español de un filo ("Porifera" → "Poríferos"); el resto, igual."""
    return PHYLUM_ES.get(_key(name), name) if name else name


def _spanish_phyla(fichas: list[dict[str, Any]], index: dict[str, Any] | None) -> None:
    for f in fichas:
        f["phylum_es"] = phylum_es(f.get("phylum_es"))
    for p in (index or {}).get("phyla", []):
        p["name"] = phylum_es(p.get("name"))


@dataclass
class _Doc:
    slug: str
    dir: Path
    fichas: list[dict[str, Any]]
    gbif: dict[str, dict[str, Any]]
    index: dict[str, Any] | None


def _load_docs(staging_dir: Path, report: PublishReport) -> list[_Doc]:
    docs: list[_Doc] = []
    for d in sorted(p for p in staging_dir.iterdir() if p.is_dir()):
        fichas_path = d / "fichas.json"
        if not fichas_path.is_file():
            continue
        fichas = _read_json(fichas_path)
        gbif_path = d / "gbif.json"
        gbif: dict[str, dict[str, Any]] = {}
        if gbif_path.is_file():
            gbif = {g["ficha_id"]: g for g in _read_json(gbif_path)}
        else:
            report.warnings.append(f"{d.name}: falta gbif.json")
        index_path = d / "indice.json"
        index = _read_json(index_path) if index_path.is_file() else None
        _spanish_phyla(fichas, index)
        docs.append(_Doc(nfc(d.name), d, sorted(fichas, key=lambda f: f["id"]), gbif, index))
    return docs


def _load_review(staging_dir: Path) -> ReviewFile:
    path = staging_dir / "review.json"
    if not path.is_file():
        return ReviewFile()
    return ReviewFile.model_validate(_read_json(path))


# ---------------------------------------------------------------- construcción


@dataclass
class _Built:
    catalog: Catalog
    files: dict[str, bytes]  # ruta relativa a catalog/ → contenido (imágenes)


def _build_topics(docs: list[_Doc], report: PublishReport) -> tuple[list[Topic], dict]:
    """Devuelve (temas, mapa (doc_slug, phylum_es) → topic_id)."""
    topics = [Topic(id=BLOCK, name=BLOCK_NAME, block=BLOCK, parent_id=None, order=0)]
    phylum_map: dict[tuple[str, str], str] = {}
    doc_entries = []
    for doc in docs:
        source = doc.index["source_file"] if doc.index else doc.fichas[0]["source_file"]
        tid, name, number = doc_topic_from_source(source)
        doc_entries.append((number if number is not None else 10_000, tid, name, doc))
    doc_entries.sort(key=lambda e: (e[0], e[1]))
    seen_ids: set[str] = {BLOCK}
    for pos, (_, tid, name, doc) in enumerate(doc_entries, start=1):
        if tid in seen_ids:
            report.errors.append(f"Id de tema repetido: {tid} ({doc.slug})")
            continue
        seen_ids.add(tid)
        topics.append(Topic(id=tid, name=name, block=BLOCK, parent_id=BLOCK, order=pos))
        # Filos en el orden del índice; los que no estén en el índice, al final.
        ordered: list[str] = []
        if doc.index:
            phyla = sorted(
                doc.index.get("phyla", []),
                key=lambda p: [int(x) if x.isdigit() else 0 for x in p["number"].split(".")],
            )
            ordered = [p["name"] for p in phyla]
        extra = sorted(
            {f["phylum_es"] for f in doc.fichas if f.get("phylum_es")} - set(ordered)
        )
        for ph in extra:
            report.warnings.append(f"{doc.slug}: filo '{ph}' no figura en el índice")
        for order, ph in enumerate(ordered + extra, start=1):
            pid = f"{tid}-{slugify(ph)}"
            if pid in seen_ids:
                report.errors.append(f"Id de tema repetido: {pid}")
                continue
            seen_ids.add(pid)
            topics.append(Topic(id=pid, name=ph, block=BLOCK, parent_id=tid, order=order))
            phylum_map[(doc.slug, ph)] = pid
    return topics, phylum_map


def _answer_name(ficha: dict, gbif: dict | None, review: FichaReview | None) -> str:
    if review and review.answer_name:
        return nfc(review.answer_name.strip())
    name = (gbif or {}).get("cleaned_name") or ficha["species_raw"]
    name = " ".join(name.split())
    if re.search(r"\bspp?\.?\s*$", ficha["species_raw"]) and len(name.split()) == 1:
        name = f"{name} sp."
    return name


def _build(staging_dir: Path, report: PublishReport, existing_confusions: list[Confusion]):
    docs = _load_docs(staging_dir, report)
    review = _load_review(staging_dir)
    topics, phylum_map = _build_topics(docs, report)

    items: list[Item] = []
    images: list[Image] = []
    files: dict[str, bytes] = {}
    item_ids: dict[str, str] = {}  # item_id → ficha_id
    sha_owner: dict[str, str] = {}  # sha256 → "item_id (archivo)"
    known_fichas: set[str] = set()

    for doc in docs:
        for ficha in doc.fichas:
            fid = ficha["id"]
            known_fichas.add(fid)
            g = doc.gbif.get(fid)
            rev = review.fichas.get(fid)
            status, problems = decide_status(g, rev)
            if status is None:
                report.discarded.append(fid)
                continue
            answer = split_answer(_answer_name(ficha, g, rev))
            item_id = slugify(answer.name)
            if not item_id:
                report.errors.append(f"{fid}: no se puede generar id para '{answer.name}'")
                continue
            if item_id in item_ids:
                report.errors.append(
                    f"Colisión de id '{item_id}': {item_ids[item_id]} y {fid}"
                )
                continue
            item_ids[item_id] = fid
            source = Source(file=ficha["source_file"], page=ficha["page"])

            # Imágenes
            discard_files = {d.file for d in (rev.images if rev else []) if d.discard}
            image_ids: list[str] = []
            for raw in ficha.get("images", []):
                if raw["file"] in discard_files:
                    report.discarded_images.append(raw["file"])
                    continue
                path = doc.dir / Path(raw["file"])
                if not path.is_file():
                    report.errors.append(f"{fid}: no existe la imagen {raw['file']}")
                    continue
                data = path.read_bytes()
                sha = hashlib.sha256(data).hexdigest()
                if sha in sha_owner:
                    report.exact_duplicates.append(
                        f"{item_id} ({raw['file']}) = {sha_owner[sha]}; se conserva la primera"
                    )
                    continue
                sha_owner[sha] = f"{item_id} ({raw['file']})"
                jpeg, w, h, phash = encode_image(data)
                image_id = f"img-{sha[:12]}"
                rel = f"images/{item_id}/{image_id}.jpg"
                files[rel] = jpeg
                image_ids.append(image_id)
                images.append(
                    Image(
                        id=image_id, item_id=item_id, file=rel, width=w, height=h,
                        sha256=sha, phash=phash,
                        source=Source(file=ficha["source_file"], page=raw["page"]),
                    )
                )

            taxonomy = None
            if g and g.get("taxonomy"):
                keys = ("kingdom", "phylum", "class", "order", "family", "genus")
                taxonomy = Taxonomy.model_validate({k: g["taxonomy"].get(k) for k in keys})
            tax_es_data = {
                "phylum": ficha.get("phylum_es"), "class": ficha.get("class_es"),
                "order": ficha.get("order_es"), "family": ficha.get("family_es"),
            }
            taxonomy_es = (
                TaxonomyEs.model_validate(tax_es_data) if any(tax_es_data.values()) else None
            )
            topic_id = phylum_map.get((doc.slug, ficha.get("phylum_es") or ""))
            if topic_id is None:
                report.warnings.append(f"{fid}: sin filo; se asigna al tema del documento")
                topic_id = doc_topic_from_source(ficha["source_file"])[0]
            common = [c.strip() for c in (ficha.get("common_name") or "").split(",")]
            notes = [f"GBIF: {n}" for n in (g or {}).get("notes", [])]
            notes += [f"Extractor: {w}" for w in ficha.get("warnings", [])]
            items.append(
                Item(
                    id=item_id, kind="species", status=status, answer=answer,
                    name_in_source=ficha["species_raw"],
                    common_names_es=[c for c in common if c],
                    taxonomy=taxonomy, taxonomy_es=taxonomy_es,
                    gbif_key=(g or {}).get("accepted_key") or (g or {}).get("gbif_key"),
                    topic_ids=[topic_id], regions=[r.id for r in DEFAULT_REGIONS],
                    image_ids=image_ids, sources=[source], problems=problems, notes=notes,
                )
            )
            if status == "exam":
                report.exam += 1
            else:
                report.problem += 1

    for fid in sorted(set(review.fichas) - known_fichas):
        report.warnings.append(f"review.json menciona una ficha inexistente: {fid}")

    # Casi duplicados entre items distintos
    hashes = [(im, imagehash.hex_to_hash(im.phash)) for im in images]
    for i, (a, ha) in enumerate(hashes):
        for b, hb in hashes[i + 1:]:
            if a.item_id != b.item_id and (dist := ha - hb) <= NEAR_DUP_DISTANCE:
                report.near_duplicates.append(
                    f"{a.item_id}/{a.id} ~ {b.item_id}/{b.id} (distancia {dist})"
                )

    order = {im_id: n for it in items for n, im_id in enumerate(it.image_ids)}
    catalog = Catalog(
        schema_version=SCHEMA_VERSION,
        regions=sorted(DEFAULT_REGIONS, key=lambda r: r.id),
        topics=sorted(topics, key=lambda t: t.id),
        items=sorted(items, key=lambda it: it.id),
        images=sorted(images, key=lambda im: (im.item_id, order.get(im.id, 0), im.id)),
        confusions=existing_confusions,
    )
    report.images = len(images)
    report.total_bytes = sum(len(b) for b in files.values())
    return _Built(catalog, files)


# ---------------------------------------------------------------- validación


def validate_catalog(cat: Catalog) -> list[str]:
    """Integridad referencial. Devuelve la lista de errores (vacía = válido)."""
    errors: list[str] = []
    cat = Catalog.model_validate(cat.model_dump(by_alias=True))  # revalida el conjunto

    def dupes(kind: str, ids: list[str]) -> None:
        seen: set[str] = set()
        for i in ids:
            if i in seen:
                errors.append(f"{kind} con id repetido: {i}")
            seen.add(i)

    dupes("Región", [r.id for r in cat.regions])
    dupes("Tema", [t.id for t in cat.topics])
    dupes("Item", [i.id for i in cat.items])
    dupes("Imagen", [i.id for i in cat.images])
    dupes("Confusión", [c.id for c in cat.confusions])
    regions = {r.id for r in cat.regions}
    topics = {t.id for t in cat.topics}
    items = {i.id for i in cat.items}
    images = {i.id: i for i in cat.images}
    for t in cat.topics:
        if t.parent_id is not None and t.parent_id not in topics:
            errors.append(f"Tema {t.id}: parent_id inexistente {t.parent_id}")
    for it in cat.items:
        for tid in it.topic_ids:
            if tid not in topics:
                errors.append(f"Item {it.id}: tema inexistente {tid}")
        for rid in it.regions:
            if rid not in regions:
                errors.append(f"Item {it.id}: región inexistente {rid}")
        for iid in it.image_ids:
            if iid not in images:
                errors.append(f"Item {it.id}: imagen inexistente {iid}")
            elif images[iid].item_id != it.id:
                errors.append(f"Item {it.id}: la imagen {iid} pertenece a otro item")
    for im in cat.images:
        if im.item_id not in items:
            errors.append(f"Imagen {im.id}: item inexistente {im.item_id}")
    for c in cat.confusions:
        if len(c.items) < 2:
            errors.append(f"Confusión {c.id}: necesita al menos 2 items")
        for iid in c.items:
            if iid not in items:
                errors.append(f"Confusión {c.id}: item inexistente {iid}")
    return errors


# ---------------------------------------------------------------- PROBLEMAS.md


def _md(s: str | None) -> str:
    return (s or "").replace("|", "\\|").replace("\n", " ")


def render_problems_md(cat: Catalog) -> str:
    def src(it: Item) -> str:
        return "; ".join(f"{s.file}, p. {s.page}" for s in it.sources)

    problem_items = [it for it in cat.items if it.status == "problem"]
    lines = [
        "# Casos problemáticos del catálogo",
        "",
        "Generado automáticamente por `visu_importer.publish`; no editar a mano.",
        ("Estos nombres quedan FUERA de la lista de examen (se conservan como ejemplo). "
        "Las propuestas no se aplican solas: para corregir un nombre hay que fijar "
        "`answer_name` en `staging/review.json`."),
        "",
        f"## Problemáticos ({len(problem_items)})",
        "",
        "| Nombre en temario | Tipo(s) | Detalle | Propuesta | Documento y página |",
        "|---|---|---|---|---|",
    ]
    for it in problem_items:
        blocking = [p for p in it.problems if p.type not in NON_BLOCKING] or it.problems
        lines.append(
            f"| {_md(it.name_in_source)} | {_md(', '.join(p.type for p in blocking))} | "
            f"{_md(' / '.join(p.detail for p in blocking))} | "
            f"{_md(', '.join(p.proposed_name for p in blocking if p.proposed_name))} | "
            f"{_md(src(it))} |"
        )
    tax = [
        (it, p) for it in cat.items for p in it.problems if p.type in NON_BLOCKING
    ]
    lines += [
        "",
        f"## Errores de taxonomía no bloqueantes ({len(tax)})",
        "",
        ("El nombre científico es correcto (entran en examen si no tienen otro problema), "
        "pero la clasificación del temario es incorrecta."),
        "",
        "| Nombre en temario | Estado | Detalle | Documento y página |",
        "|---|---|---|---|",
    ]
    for it, p in tax:
        estado = "examen" if it.status == "exam" else "problemático"
        lines.append(
            f"| {_md(it.name_in_source)} | {estado} | {_md(p.detail)} | {_md(src(it))} |"
        )
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------------- escritura


def _write_if_changed(path: Path, data: bytes) -> None:
    if path.is_file() and path.read_bytes() == data:
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)


def _load_confusions(catalog_dir: Path, report: PublishReport) -> list[Confusion]:
    path = catalog_dir / CONFUSIONS
    if not path.is_file():
        return []
    try:
        return [Confusion.model_validate(c) for c in _read_json(path)]
    except Exception as exc:  # noqa: BLE001
        report.errors.append(f"{CONFUSIONS} inválido: {exc}")
        return []


def publish(staging_dir: Path, catalog_dir: Path, dry_run: bool = False) -> PublishReport:
    """Genera catalog/ a partir de staging/. Si hay errores no escribe nada."""
    staging_dir, catalog_dir = Path(staging_dir), Path(catalog_dir)
    report = PublishReport(dry_run=dry_run)
    if not staging_dir.is_dir():
        report.errors.append(f"No existe el directorio de staging: {staging_dir}")
        return report
    confusions = _load_confusions(catalog_dir, report)
    built = _build(staging_dir, report, confusions)
    if not report.errors:
        report.errors += validate_catalog(built.catalog)
    if report.errors or dry_run:
        return report

    cat = built.catalog
    outputs: dict[str, bytes] = {
        "schema_version.json": _dump_json({"schema_version": cat.schema_version}),
        "regions.json": _dump_models(cat.regions),
        "topics.json": _dump_models(cat.topics),
        "items.json": _dump_models(cat.items),
        "images.json": _dump_models(cat.images),
        "schema/catalog.schema.json": _dump_json(Catalog.model_json_schema(by_alias=True)),
        "schema/review.schema.json": _dump_json(ReviewFile.model_json_schema(by_alias=True)),
        REPORT_MD: render_problems_md(cat).encode("utf-8"),
    }
    if not (catalog_dir / CONFUSIONS).is_file():
        outputs[CONFUSIONS] = _dump_json([])
    outputs.update(built.files)

    catalog_dir.mkdir(parents=True, exist_ok=True)
    # images/ pertenece por completo al publicador: se borra lo que sobra.
    images_dir = catalog_dir / "images"
    if images_dir.is_dir():
        wanted = {catalog_dir / Path(rel) for rel in built.files}
        for p in sorted(images_dir.rglob("*"), reverse=True):
            if p.is_file() and p not in wanted:
                p.unlink()
            elif p.is_dir() and not any(p.iterdir()):
                p.rmdir()
    for rel, data in sorted(outputs.items()):
        _write_if_changed(catalog_dir / Path(rel), data)
    report.written = True
    return report


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description="Publica el catálogo desde staging/")
    ap.add_argument("--staging", type=Path, default=Path("staging"))
    ap.add_argument("--catalog", type=Path, default=Path("catalog"))
    ap.add_argument("--dry-run", action="store_true", help="valida sin escribir")
    args = ap.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")
    report = publish(args.staging, args.catalog, dry_run=args.dry_run)
    print(report.summary())
    return 0 if report.ok else 1


if __name__ == "__main__":
    raise SystemExit(main())
