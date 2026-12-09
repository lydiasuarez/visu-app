"""Extractor de fichas VISU a partir de los PDF de la academia ECOEM.

Cada página de especie de estos PDF (exportados desde Word, A4 apaisado) tiene:

- arriba a la izquierda, la cabecera de grupo (``1. Phylum Ctenóforos.``);
- a la derecha, una o dos fotografías de la especie;
- abajo a la izquierda, un bloque ``Clave: valor`` (Nombre común, Especie,
  Familia, Orden, Clase).

Entre las fichas se repiten páginas de índice con el árbol taxonómico
(Phylum → Clase → Orden), que se exporta aparte como ``indice.json``.

Uso::

    python -m visu_importer.extract_ecoem <pdf o carpeta> --out staging

Todo el texto extraído se normaliza a Unicode NFC (los nombres de archivo en
disco pueden venir en NFD) y todas las rutas se manejan con ``pathlib`` para
que funcione igual en Windows.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

import pymupdf
from pydantic import BaseModel, Field

# --------------------------------------------------------------------------
# Modelos
# --------------------------------------------------------------------------


class RawImage(BaseModel):
    """Foto extraída de una página (sin procesar)."""

    file: str  # ruta relativa al directorio de salida del documento, con "/"
    page: int  # página (1-based)
    width_px: int
    height_px: int
    # Rectángulo en puntos de la página tal como se muestra (sin recortar:
    # puede salirse de la página si en Word la imagen desborda).
    bbox: tuple[float, float, float, float]
    sha256: str  # hash de los bytes escritos en disco


class RawFicha(BaseModel):
    """Ficha de especie tal como aparece en el PDF (sin validar)."""

    id: str  # estable: <doc_slug>-p005
    source_file: str  # nombre original del PDF, en NFC
    page: int  # 1-based
    group_header: str | None = None  # p. ej. "1. Phylum Ctenóforos."
    phylum_es: str | None = None  # p. ej. "Ctenóforos"
    common_name: str | None = None  # None si viene vacío
    species_raw: str  # exactamente como en el PDF (solo strip)
    family_es: str | None = None
    order_es: str | None = None
    class_es: str | None = None
    images: list[RawImage] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class IndexOrder(BaseModel):
    number: str
    name: str


class IndexClass(BaseModel):
    number: str
    name: str
    orders: list[IndexOrder] = Field(default_factory=list)


class IndexPhylum(BaseModel):
    number: str
    name: str
    classes: list[IndexClass] = Field(default_factory=list)


class DocIndex(BaseModel):
    """Árbol taxonómico de la página de índice (best-effort)."""

    source_file: str
    title: str | None = None  # p. ej. "Animales I: Invertebrados no artrópodos."
    pages: list[int] = Field(default_factory=list)  # páginas donde aparece el índice
    phyla: list[IndexPhylum] = Field(default_factory=list)


# --------------------------------------------------------------------------
# Utilidades de texto
# --------------------------------------------------------------------------


def nfc(text: str) -> str:
    return unicodedata.normalize("NFC", text)


def doc_slug(name: str) -> str:
    """Slug ASCII en minúsculas a partir del nombre de archivo (sin extensión).

    >>> doc_slug("Visu. Animales II. Ctenóforos, Platelmintos.pdf")
    'visu-animales-ii-ctenoforos-platelmintos'
    """
    stem = Path(name).stem if name.lower().endswith(".pdf") else name
    ascii_text = (
        unicodedata.normalize("NFKD", stem).encode("ascii", "ignore").decode("ascii").lower()
    )
    return re.sub(r"[^a-z0-9]+", "-", ascii_text).strip("-")


# Claves del bloque de ficha → nombre del campo. Se comparan sin tildes y en
# minúsculas para tolerar variaciones ("Nombre comun", "ESPECIE"...).
_FIELD_KEYS: dict[str, str] = {
    "nombre comun": "common_name",
    "nombre vulgar": "common_name",
    "especie": "species_raw",
    "familia": "family_es",
    "orden": "order_es",
    "clase": "class_es",
}

# "Clave: valor" con espacio opcional tras los dos puntos (``Especie:Foo bar``).
_KEY_LINE_RE = re.compile(r"^\s*([A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]{3,20}?)\s*:\s*(.*)$")
_HEADER_RE = re.compile(r"^\s*(\d+(?:\.\d+)*)\.?\s*Phylum\s+(.+?)\s*\.?\s*$", re.IGNORECASE)


def _strip_accents_lower(text: str) -> str:
    decomposed = unicodedata.normalize("NFKD", text)
    return "".join(c for c in decomposed if not unicodedata.combining(c)).lower().strip()


def _clean(value: str) -> str:
    return re.sub(r"\s+", " ", nfc(value)).strip()


def species_warnings(species: str) -> list[str]:
    """Avisos sobre la forma del nombre científico (no valida contra referencias)."""
    warnings: list[str] = []
    if not species:
        return ["sin nombre de especie"]
    if re.search(r"\bspp?\.(\s|$)", species):
        warnings.append("nombre con 'sp.'")
    if "(" in species or ")" in species:
        warnings.append("nombre con paréntesis")
    elif (
        not re.fullmatch(r"[A-Z][a-zë-]+ [a-zë-]+", species) and "nombre con 'sp.'" not in warnings
    ):
        warnings.append("nombre no es binomio")
    return warnings


def parse_ficha_text(text: str) -> dict:
    """Analiza el texto de una página de ficha (función pura).

    Devuelve un dict con las claves ``group_header``, ``phylum_es``,
    ``common_name``, ``species_raw``, ``family_es``, ``order_es``,
    ``class_es`` y ``warnings``. Si la página no tiene ``Especie:``,
    ``species_raw`` es ``None`` (no es una ficha).
    """
    result: dict = {
        "group_header": None,
        "phylum_es": None,
        "common_name": None,
        "species_raw": None,
        "family_es": None,
        "order_es": None,
        "class_es": None,
        "warnings": [],
    }
    warnings: list[str] = result["warnings"]
    seen: set[str] = set()
    current: str | None = None  # campo al que se añaden líneas de continuación

    for raw_line in nfc(text).splitlines():
        line = raw_line.strip()
        if not line:
            continue
        header = _HEADER_RE.match(line)
        if header and result["group_header"] is None:
            result["group_header"] = _clean(line)
            result["phylum_es"] = _clean(header.group(2))
            current = None
            continue
        key_match = _KEY_LINE_RE.match(line)
        field = _FIELD_KEYS.get(_strip_accents_lower(key_match.group(1))) if key_match else None
        if field:
            value = _clean(key_match.group(2))
            if field in seen:
                warnings.append(f"campo repetido: {key_match.group(1).strip()}")
                current = None
                continue
            seen.add(field)
            result[field] = value
            current = field
            continue
        if current and result[current]:
            # Valor partido en varias líneas (p. ej. nombre común largo).
            result[current] = f"{result[current]} {_clean(line)}"
            warnings.append(f"valor en varias líneas: {current}")
        elif current:
            # Clave vacía seguida de texto suelto: no lo asignamos, lo avisamos.
            warnings.append(f"texto no reconocido: {_clean(line)!r}")
        else:
            warnings.append(f"texto no reconocido: {_clean(line)!r}")

    for field in ("common_name", "family_es", "order_es", "class_es"):
        if result[field] == "":
            result[field] = None
    if result["species_raw"] is not None:
        warnings.extend(species_warnings(result["species_raw"]))
        if result["group_header"] is None:
            warnings.append("sin cabecera de grupo")
        for field, label in (
            ("family_es", "Familia"),
            ("order_es", "Orden"),
            ("class_es", "Clase"),
        ):
            if field not in seen:
                warnings.append(f"falta el campo {label}")
            elif result[field] is None:
                warnings.append(f"campo {label} vacío")
    return result


# --------------------------------------------------------------------------
# Índice (árbol taxonómico)
# --------------------------------------------------------------------------

_INDEX_LINE_RE = re.compile(
    r"^\s*(\d+(?:\.\d+)*)\.\s*(Phylum|Clase|Orden)\s+(.+?)\s*$", re.IGNORECASE
)


def is_index_text(text: str) -> bool:
    """Una página de índice tiene varias líneas ``n.n. Clase ...`` / ``Orden ...``."""
    hits = sum(1 for line in nfc(text).splitlines() if _INDEX_LINE_RE.match(line))
    return hits >= 3 and "Especie" not in text


def parse_index_text(text: str) -> tuple[str | None, list[IndexPhylum]]:
    """Analiza el texto de la página de índice. Devuelve (título, phyla)."""
    title: str | None = None
    phyla: list[IndexPhylum] = []
    for raw_line in nfc(text).splitlines():
        line = raw_line.strip()
        if not line:
            continue
        m = _INDEX_LINE_RE.match(line)
        if not m:
            if title is None and not phyla:
                title = _clean(line)
            continue
        number, rank, name = m.group(1), m.group(2).lower(), _clean(m.group(3)).rstrip(".")
        if rank == "phylum":
            phyla.append(IndexPhylum(number=number, name=name))
        elif rank == "clase" and phyla:
            phyla[-1].classes.append(IndexClass(number=number, name=name))
        elif rank == "orden" and phyla and phyla[-1].classes:
            phyla[-1].classes[-1].orders.append(IndexOrder(number=number, name=name))
    return title, phyla


def _index_warnings(ficha: RawFicha, index: DocIndex) -> list[str]:
    """Compara la ficha con el índice del documento (solo avisa)."""
    if not index.phyla:
        return []
    warnings: list[str] = []
    norm = _strip_accents_lower
    phylum = next((p for p in index.phyla if norm(p.name) == norm(ficha.phylum_es or "")), None)
    if phylum is None:
        warnings.append(f"phylum no figura en el índice: {ficha.phylum_es}")
        return warnings
    cls = next((c for c in phylum.classes if norm(c.name) == norm(ficha.class_es or "")), None)
    if cls is None:
        warnings.append(f"clase no figura en el índice: {ficha.class_es}")
        return warnings
    order_names = {norm(o.name) for o in cls.orders}
    # Algunos órdenes del índice llevan alternativas: "Beroides o Beroida".
    order_names |= {norm(part) for o in cls.orders for part in o.name.split(" o ")}
    if norm(ficha.order_es or "") not in order_names:
        warnings.append(f"orden no figura en el índice bajo la clase {cls.name}: {ficha.order_es}")
    return warnings


# --------------------------------------------------------------------------
# Imágenes
# --------------------------------------------------------------------------

# Una foto de especie ocupa buena parte de la página; logos y barras no.
MIN_PHOTO_SIDE_PT = 100.0
MIN_PHOTO_AREA_FRACTION = 0.04
# Un xref que aparece en más de esta fracción de páginas es decoración.
DECORATION_PAGE_FRACTION = 0.3


def _decorative_xrefs(doc: pymupdf.Document) -> set[int]:
    counts: Counter[int] = Counter()
    for page in doc:
        for xref in {img[0] for img in page.get_images(full=True)}:
            counts[xref] += 1
    limit = max(3, int(len(doc) * DECORATION_PAGE_FRACTION))
    return {xref for xref, n in counts.items() if n > limit}


def select_photos(page: pymupdf.Page, decorative: set[int]) -> list[dict]:
    """Devuelve las imágenes de la página que son fotos (por tamaño mostrado)."""
    page_area = abs(page.rect)
    photos: list[dict] = []
    seen: set[tuple[int, tuple[float, ...]]] = set()
    for info in page.get_image_info(xrefs=True):
        xref = info.get("xref", 0)
        if xref <= 0 or xref in decorative:
            continue  # xref 0 = imagen en línea (decoración de portada)
        rect = pymupdf.Rect(info["bbox"])
        visible = rect & page.rect
        if visible.is_empty:
            continue
        if min(rect.width, rect.height) < MIN_PHOTO_SIDE_PT:
            continue
        if abs(visible) < page_area * MIN_PHOTO_AREA_FRACTION:
            continue
        key = (xref, tuple(round(v, 1) for v in rect))
        if key in seen:
            continue
        seen.add(key)
        photos.append(info)
    # Orden de lectura: de izquierda a derecha y de arriba abajo.
    photos.sort(key=lambda i: (round(i["bbox"][0]), round(i["bbox"][1])))
    return photos


def _image_bytes(doc: pymupdf.Document, xref: int) -> tuple[bytes, str, int, int]:
    """Bytes originales de la imagen y su extensión.

    Si la imagen tiene máscara (smask/alfa) se compone con pymupdf.Pixmap y
    se guarda como PNG, porque los bytes originales sin máscara saldrían mal.
    """
    info = doc.extract_image(xref)
    if info.get("smask"):
        base = pymupdf.Pixmap(doc, xref)
        if base.alpha:
            base = pymupdf.Pixmap(base, 0)
        if base.colorspace and base.colorspace.n not in (1, 3):
            base = pymupdf.Pixmap(pymupdf.csRGB, base)
        mask = pymupdf.Pixmap(doc, info["smask"])
        pix = pymupdf.Pixmap(base, mask)
        return pix.tobytes("png"), "png", pix.width, pix.height
    ext = info["ext"].lower()
    if ext in ("jpeg", "jpe"):
        ext = "jpg"
    if ext not in ("jpg", "png", "gif", "bmp", "tiff", "webp", "jp2", "jpx"):
        # Formatos raros (jbig2, ccitt...): convertimos a PNG para poder verlos.
        pix = pymupdf.Pixmap(doc, xref)
        if pix.colorspace and pix.colorspace.n not in (1, 3):
            pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
        return pix.tobytes("png"), "png", pix.width, pix.height
    return info["image"], ext, info["width"], info["height"]


# --------------------------------------------------------------------------
# Extracción
# --------------------------------------------------------------------------


def extract_pdf(pdf_path: Path, out_dir: Path) -> list[RawFicha]:
    """Extrae las fichas de un PDF y escribe las fotos en ``out_dir/images``."""
    return _extract(pdf_path, out_dir)[0]


def _extract(pdf_path: Path, out_dir: Path) -> tuple[list[RawFicha], DocIndex]:
    pdf_path = Path(pdf_path)
    out_dir = Path(out_dir)
    source_file = nfc(pdf_path.name)
    slug = doc_slug(source_file)
    images_dir = out_dir / "images"
    images_dir.mkdir(parents=True, exist_ok=True)

    fichas: list[RawFicha] = []
    index = DocIndex(source_file=source_file)
    with pymupdf.open(pdf_path) as doc:
        decorative = _decorative_xrefs(doc)
        for page in doc:
            page_no = page.number + 1
            try:
                text = nfc(page.get_text("text"))
                if is_index_text(text):
                    index.pages.append(page_no)
                    if not index.phyla:
                        index.title, index.phyla = parse_index_text(text)
                    continue
                parsed = parse_ficha_text(text)
                if parsed["species_raw"] is None:
                    continue  # portada, aviso legal, página en blanco...
                ficha_id = f"{slug}-p{page_no:03d}"
                ficha = RawFicha(
                    id=ficha_id,
                    source_file=source_file,
                    page=page_no,
                    **{k: v for k, v in parsed.items()},
                )
                for n, info in enumerate(select_photos(page, decorative), start=1):
                    try:
                        data, ext, w, h = _image_bytes(doc, info["xref"])
                    except Exception as exc:  # noqa: BLE001 - nunca abortar por una imagen
                        ficha.warnings.append(f"no se pudo extraer la imagen {n}: {exc}")
                        continue
                    name = f"{ficha_id}_{n}.{ext}"
                    (images_dir / name).write_bytes(data)
                    ficha.images.append(
                        RawImage(
                            file=f"images/{name}",
                            page=page_no,
                            width_px=w,
                            height_px=h,
                            bbox=tuple(round(v, 2) for v in info["bbox"]),
                            sha256=hashlib.sha256(data).hexdigest(),
                        )
                    )
                if not ficha.images:
                    ficha.warnings.append("sin foto")
                fichas.append(ficha)
            except Exception as exc:  # noqa: BLE001 - una página rota no para el lote
                print(f"[aviso] {source_file} p{page_no}: error {exc!r}", file=sys.stderr)

    for ficha in fichas:
        ficha.warnings.extend(_index_warnings(ficha, index))
    return fichas, index


def _write_json(path: Path, data: object) -> None:
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def run(inputs: Path, out_root: Path) -> int:
    pdfs = sorted(inputs.glob("*.pdf")) if inputs.is_dir() else [inputs]
    if not pdfs:
        print(f"No se encontraron PDF en {inputs}", file=sys.stderr)
        return 1
    for pdf in pdfs:
        slug = doc_slug(nfc(pdf.name))
        out_dir = out_root / slug
        fichas, index = _extract(pdf, out_dir)
        _write_json(out_dir / "fichas.json", [f.model_dump(mode="json") for f in fichas])
        _write_json(out_dir / "indice.json", index.model_dump(mode="json"))
        n_photos = sum(len(f.images) for f in fichas)
        n_warn = sum(len(f.warnings) for f in fichas)
        no_photo = [f.page for f in fichas if not f.images]
        print(f"\n== {nfc(pdf.name)}  ->  {out_dir}")
        print(f"   fichas: {len(fichas)}   fotos: {n_photos}   avisos: {n_warn}")
        print(f"   índice: {len(index.phyla)} phyla en páginas {index.pages[:3]}...")
        print(f"   páginas con especie y sin foto: {no_photo or 'ninguna'}")
        for f in fichas:
            for w in f.warnings:
                print(f"   - p{f.page:03d} {f.species_raw}: {w}")
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Extrae fichas VISU de los PDF de ECOEM.")
    parser.add_argument("input", type=Path, help="PDF o carpeta con PDF")
    parser.add_argument("--out", type=Path, default=Path("staging"), help="carpeta de salida")
    args = parser.parse_args(argv)
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8")  # consola de Windows
    return run(args.input, args.out)


if __name__ == "__main__":
    sys.exit(main())
