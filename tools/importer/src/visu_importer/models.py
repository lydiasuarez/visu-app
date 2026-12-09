"""Modelos del catálogo y de la revisión (fuente única de verdad).

De aquí se generan el JSON Schema (validación del catálogo) y los tipos TypeScript de la app.
Ver docs/05-modelo-datos.md.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

SCHEMA_VERSION = 1

ItemKind = Literal["species", "mineral", "rock", "fossil"]

# "exam": entra en la lista de examen y en los ejercicios.
# "problem": caso problemático; se conserva como ejemplo, NO se pregunta.
ItemStatus = Literal["exam", "problem"]

ProblemType = Literal[
    "typo_corrected",  # GBIF propone corregir una errata
    "synonym",  # el nombre del temario es un sinónimo; GBIF propone el aceptado
    "genus_only",  # "sp." o epíteto inexistente
    "name_modified",  # se limpió el nombre (paréntesis, subgénero…)
    "disputed",  # dudoso según otras fuentes (p. ej. WoRMS)
    "not_found",
    "ambiguous",
    "taxonomy_error",  # la taxonomía del temario es incorrecta (el nombre sí vale)
    "other",
]


class _Model(BaseModel):
    model_config = ConfigDict(extra="forbid")


class Source(_Model):
    file: str  # nombre original del documento
    page: int  # 1-based


class Answer(_Model):
    """Lo que se pide en el examen."""

    name: str  # "Mus musculus" / "Cuarzo"
    genus: str | None = None
    epithet: str | None = None


class Taxonomy(_Model):
    """Taxonomía en latín (GBIF)."""

    kingdom: str | None = None
    phylum: str | None = None
    class_: str | None = Field(default=None, alias="class")
    order: str | None = None
    family: str | None = None
    genus: str | None = None

    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class TaxonomyEs(_Model):
    """Taxonomía tal como aparece en el temario (español o mezcla)."""

    phylum: str | None = None
    class_: str | None = Field(default=None, alias="class")
    order: str | None = None
    family: str | None = None

    model_config = ConfigDict(extra="forbid", populate_by_name=True)


class Problem(_Model):
    type: ProblemType
    detail: str  # explicación en español
    proposed_name: str | None = None  # propuesta (GBIF o revisor); no se aplica sola


class Item(_Model):
    id: str  # slug estable, p. ej. "cestum-veneris"
    kind: ItemKind = "species"
    status: ItemStatus
    answer: Answer  # en "problem" es el nombre tal cual en el temario (limpio)
    name_in_source: str  # exactamente como venía en el documento
    common_names_es: list[str] = Field(default_factory=list)
    taxonomy: Taxonomy | None = None
    taxonomy_es: TaxonomyEs | None = None
    gbif_key: int | None = None
    topic_ids: list[str] = Field(default_factory=list)
    regions: list[str] = Field(default_factory=list)
    image_ids: list[str] = Field(default_factory=list)
    sources: list[Source] = Field(default_factory=list)
    problems: list[Problem] = Field(default_factory=list)
    notes: list[str] = Field(default_factory=list)  # avisos/info adicional (GBIF, extractor)


class Image(_Model):
    id: str  # "img-" + 12 primeros hex del sha256 del archivo ORIGINAL
    item_id: str
    file: str  # relativo a catalog/, p. ej. "images/cestum-veneris/img-3fa9c1d2e4f5.jpg"
    width: int
    height: int
    sha256: str  # del archivo original extraído
    phash: str  # hash perceptual (hex) para detectar casi-duplicados
    source: Source


class Topic(_Model):
    id: str
    name: str
    block: str  # "animales", "plantas", "rocas"…
    parent_id: str | None = None
    order: int = 0


class Region(_Model):
    id: str
    name: str


class Confusion(_Model):
    id: str
    items: list[str]  # ids de Item (2 o más)
    differences: str = ""
    tips: list[str] = Field(default_factory=list)
    origin: Literal["manual", "detected"] = "manual"


class Catalog(_Model):
    """Representación completa en memoria del catálogo."""

    schema_version: int = SCHEMA_VERSION
    regions: list[Region] = Field(default_factory=list)
    topics: list[Topic] = Field(default_factory=list)
    items: list[Item] = Field(default_factory=list)
    images: list[Image] = Field(default_factory=list)
    confusions: list[Confusion] = Field(default_factory=list)


# ---------------------------------------------------------------- revisión

ReviewDecision = Literal["auto", "exam", "problem", "discard"]


class ImageDecision(_Model):
    file: str  # ruta de la imagen en staging (RawImage.file)
    discard: bool = False


class FichaReview(_Model):
    """Decisión del revisor sobre una ficha de staging. Sobrevive a reimportaciones.

    decision="auto": se aplica la regla automática (GBIF ok y sin avisos → exam; si no → problem).
    """

    ficha_id: str
    decision: ReviewDecision = "auto"
    answer_name: str | None = None  # corrección manual del nombre (si se fija, manda)
    extra_problems: list[Problem] = Field(default_factory=list)  # p. ej. "disputed" manual
    images: list[ImageDecision] = Field(default_factory=list)
    comment: str = ""
    reviewed_at: str | None = None  # ISO 8601


class ReviewFile(_Model):
    """staging/review.json"""

    schema_version: int = SCHEMA_VERSION
    fichas: dict[str, FichaReview] = Field(default_factory=dict)  # clave = ficha_id
