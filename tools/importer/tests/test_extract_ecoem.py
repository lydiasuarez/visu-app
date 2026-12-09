"""Pruebas del extractor de fichas ECOEM."""

from __future__ import annotations

import json
import unicodedata
from pathlib import Path

import pytest

from visu_importer.extract_ecoem import (
    doc_slug,
    extract_pdf,
    is_index_text,
    parse_ficha_text,
    parse_index_text,
    run,
)

REPO_ROOT = Path(__file__).resolve().parents[3]
PDF_DIR = REPO_ROOT / "material" / "pdf"

# ---------------------------------------------------------------- parser


def test_ficha_completa():
    text = (
        "1. Phylum Ctenóforos.\n"
        "Nombre común: Cinturón de Venus\n"
        "Especie: Cestum veneris\n"
        "Familia: Céstidos\n"
        "Orden: Cestídeos\n"
        "Clase: Tentaculados\n"
    )
    r = parse_ficha_text(text)
    assert r["group_header"] == "1. Phylum Ctenóforos."
    assert r["phylum_es"] == "Ctenóforos"
    assert r["common_name"] == "Cinturón de Venus"
    assert r["species_raw"] == "Cestum veneris"
    assert r["family_es"] == "Céstidos"
    assert r["order_es"] == "Cestídeos"
    assert r["class_es"] == "Tentaculados"
    assert r["warnings"] == []


def test_sin_espacio_tras_dos_puntos_y_espacios_finales():
    r = parse_ficha_text(
        "2. Phylum Platelmintos.\nNombre común:\nEspecie:Prostheceraeus vittatus  \n"
        "Familia: Euriléptidos\nOrden: Policládidos\nClase: Turbelarios\n"
    )
    assert r["species_raw"] == "Prostheceraeus vittatus"
    assert r["common_name"] is None
    assert r["warnings"] == []


def test_nombre_comun_vacio_con_espacio():
    r = parse_ficha_text(
        "Nombre común:  \nEspecie: Sycon raphanus \nFamilia: Sycettidae \n"
        "Orden: Leucosolénidos \nClase: Calcárea\n"
    )
    assert r["common_name"] is None
    assert r["family_es"] == "Sycettidae"
    assert "sin cabecera de grupo" in r["warnings"]


def test_parentesis():
    r = parse_ficha_text(
        "1. Phylum Porifera.\nNombre común:\n"
        "Especie: Clathrina (Leucoselenia) coriacea \n"
        "Familia: Clathrinidaes\nOrden: Clatrinidos\nClase: Calcárea\n"
    )
    assert r["species_raw"] == "Clathrina (Leucoselenia) coriacea"
    assert r["phylum_es"] == "Porifera"
    assert "nombre con paréntesis" in r["warnings"]
    assert "nombre no es binomio" not in r["warnings"]


def test_sp():
    r = parse_ficha_text(
        "2. Phylum Cnidarios.\nNombre común: Corales cerebroides\n"
        "Especie: Meandrina sp.\nFamilia: Meandrínidos\n"
        "Orden: Escleroactinios\nClase: Antozoos\n"
    )
    assert r["species_raw"] == "Meandrina sp."
    assert "nombre con 'sp.'" in r["warnings"]


def test_no_binomio_y_campos_ausentes():
    r = parse_ficha_text("Especie: Homo sapiens sapiens\nFamilia: Homínidos\n")
    assert "nombre no es binomio" in r["warnings"]
    assert "falta el campo Orden" in r["warnings"]
    assert "falta el campo Clase" in r["warnings"]


def test_texto_nfd_se_normaliza():
    text = unicodedata.normalize(
        "NFD", "1. Phylum Anélidos.\nNombre común: Ratón de mar\nEspecie: Aphrodita aculeata\n"
    )
    r = parse_ficha_text(text)
    assert r["phylum_es"] == "Anélidos"
    assert r["common_name"] == unicodedata.normalize("NFC", "Ratón de mar")


def test_valor_en_varias_lineas():
    r = parse_ficha_text(
        "Nombre común: Espirógrafo, palmereta,\nplumero\nEspecie: Sabella spallanzanii\n"
    )
    assert r["common_name"] == "Espirógrafo, palmereta, plumero"
    assert r["species_raw"] == "Sabella spallanzanii"


def test_pagina_sin_especie():
    r = parse_ficha_text("Reservados todos los derechos. Ni la\ntotalidad ni parte...\n")
    assert r["species_raw"] is None


def test_indice():
    text = (
        "Animales II: Invertebrados no artrópodos. \n"
        "1. Phylum Ctenóforos\n1.1. Clase Tentaculados\n1.1.1. Orden Cidípedos\n"
        "1.1.2. Orden Cestídeos\n1.2. Clase Nuda\n1.2.1. Orden Beroides o Beroida\n"
        "2. Phylum Platelmintos\n2.1. Clase Tubelarios\n3.2.  Clase Secernenteos\n"
    )
    assert is_index_text(text)
    title, phyla = parse_index_text(text)
    assert title == "Animales II: Invertebrados no artrópodos."
    assert [p.name for p in phyla] == ["Ctenóforos", "Platelmintos"]
    assert [c.name for c in phyla[0].classes] == ["Tentaculados", "Nuda"]
    assert [o.name for o in phyla[0].classes[0].orders] == ["Cidípedos", "Cestídeos"]
    assert [c.name for c in phyla[1].classes] == ["Tubelarios", "Secernenteos"]


def test_doc_slug():
    name = unicodedata.normalize(
        "NFD", "Visu. Animales II. Ctenóforos, Platelmintos y Anélidos.pdf"
    )
    assert doc_slug(name) == "visu-animales-ii-ctenoforos-platelmintos-y-anelidos"


# ---------------------------------------------------------------- integración


def _find_pdf(fragment: str) -> Path:
    if not PDF_DIR.is_dir():
        pytest.skip("no está material/pdf")
    for pdf in PDF_DIR.glob("*.pdf"):
        if fragment in unicodedata.normalize("NFC", pdf.name):
            return pdf
    pytest.skip(f"no se encuentra el PDF que contiene {fragment!r}")


@pytest.mark.parametrize(
    ("fragment", "expected_fichas", "expected_photos"),
    [("Animales I.", 40, 52), ("Animales II.", 22, 26)],
)
def test_pdf_real(tmp_path, fragment, expected_fichas, expected_photos):
    pdf = _find_pdf(fragment)
    fichas = extract_pdf(pdf, tmp_path)
    assert len(fichas) == expected_fichas
    assert [f.id for f in fichas if not f.images] == []
    assert sum(len(f.images) for f in fichas) == expected_photos
    assert len({f.id for f in fichas}) == len(fichas)
    for f in fichas:
        assert f.phylum_es and f.class_es and f.order_es and f.family_es
        for img in f.images:
            path = tmp_path / img.file
            assert path.is_file() and path.stat().st_size > 1000
            # Las fotos se muestran grandes (no logos ni barras decorativas).
            x0, y0, x1, y1 = img.bbox
            assert x1 - x0 >= 100 and y1 - y0 >= 100


def test_ascaris_y_doble_foto(tmp_path):
    pdf = _find_pdf("Animales II.")
    fichas = {f.page: f for f in extract_pdf(pdf, tmp_path)}
    ascaris = fichas[26]
    assert ascaris.species_raw == "Ascaris lumbricoides"
    assert len(ascaris.images) == 1
    assert (ascaris.images[0].width_px, ascaris.images[0].height_px) == (300, 300)
    assert len(fichas[24].images) == 2  # Trichinela spiralis
    assert fichas[13].species_raw == "Prostheceraeus vittatus"


def test_cli_escribe_json(tmp_path):
    pdf = _find_pdf("Animales II.")
    assert run(pdf, tmp_path) == 0
    out = tmp_path / doc_slug(unicodedata.normalize("NFC", pdf.name))
    fichas = json.loads((out / "fichas.json").read_text(encoding="utf-8"))
    assert len(fichas) == 22
    indice = json.loads((out / "indice.json").read_text(encoding="utf-8"))
    assert [p["name"] for p in indice["phyla"]] == [
        "Ctenóforos",
        "Platelmintos",
        "Nematodos",
        "Anélidos",
    ]
