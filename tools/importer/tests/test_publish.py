"""Tests del publicador del catálogo (staging sintético en tmp_path)."""

from __future__ import annotations

import json
from pathlib import Path

from PIL import Image as PILImage
from PIL import ImageDraw

from visu_importer.publish import (
    doc_topic_from_source,
    phylum_es,
    publish,
    slugify,
    split_answer,
)

DOC = "visu-animales-ii-test"
SOURCE = "Visu. Animales II. Ctenóforos y Platelmintos.pdf"


def _make_png(path: Path, size: tuple[int, int], seed: int) -> None:
    img = PILImage.new("RGB", size, (seed * 40 % 256, 80, 160))
    draw = ImageDraw.Draw(img)
    for i in range(12):
        x = (seed * 97 + i * 53) % size[0]
        y = (seed * 31 + i * 71) % size[1]
        draw.ellipse([x, y, x + size[0] // 5, y + size[1] // 6], fill=(i * 20, seed * 60 % 256, 30))
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, format="PNG")


def _ficha(page: int, phylum: str, species: str, common: str | None, images: list[str]) -> dict:
    return {
        "id": f"{DOC}-p{page:03d}",
        "source_file": SOURCE,
        "page": page,
        "group_header": None,
        "phylum_es": phylum,
        "common_name": common,
        "species_raw": species,
        "family_es": "Céstidos",
        "order_es": "Cestídeos",
        "class_es": "Tentaculados",
        "images": [
            {"file": f, "page": page, "width_px": 10, "height_px": 10,
             "bbox": [0, 0, 1, 1], "sha256": "x"}
            for f in images
        ],
        "warnings": ["aviso de prueba"] if page == 5 else [],
    }


def _gbif(fid: str, inp: str, cleaned: str, status: str, proposed: str | None) -> dict:
    return {
        "ficha_id": fid, "input_name": inp, "cleaned_name": cleaned, "status": status,
        "proposed_name": proposed, "genus": cleaned.split()[0], "specific_epithet": None,
        "rank": "SPECIES", "gbif_key": 111, "accepted_key": 222 if status == "ok" else None,
        "taxonomy": {"kingdom": "Animalia", "phylum": "Ctenophora", "class": "Tentaculata",
                     "order": "Cestida", "family": "Cestidae", "genus": cleaned.split()[0]},
        "confidence": 99, "match_type": "EXACT", "alternatives": [],
        "notes": [f"Errata probable en {inp}"] if status == "corrected" else [],
    }


def make_staging(root: Path, review: dict | None = None) -> Path:
    staging = root / "staging"
    d = staging / DOC
    _make_png(d / "images/a1.png", (2000, 1000), 1)  # se reduce a 1280x640
    _make_png(d / "images/a2.png", (300, 200), 2)  # no se amplía
    _make_png(d / "images/b1.png", (400, 400), 3)
    _make_png(d / "images/c1.png", (500, 300), 4)
    (d / "images/c2.png").write_bytes((d / "images/a2.png").read_bytes())  # duplicado exacto
    fichas = [
        _ficha(5, "Ctenóforos", "Cestum veneris", "Cinturón de Venus, cinta", ["images/a1.png",
                                                                             "images/a2.png"]),
        _ficha(7, "Platelmintos", "Shistosoma haematobium", None, ["images/b1.png"]),
        _ficha(9, "Platelmintos", "Meandrina sp.", "Coral", ["images/c1.png", "images/c2.png"]),
    ]
    gbif = [
        _gbif(fichas[0]["id"], "Cestum veneris", "Cestum veneris", "ok", "Cestum veneris"),
        _gbif(fichas[1]["id"], "Shistosoma haematobium", "Shistosoma haematobium",
              "corrected", "Schistosoma haematobium"),
        _gbif(fichas[2]["id"], "Meandrina sp.", "Meandrina", "genus_only", None),
    ]
    index = {
        "source_file": SOURCE, "title": "Animales II: Invertebrados.", "pages": [3],
        "phyla": [{"number": "2", "name": "Platelmintos", "classes": []},
                  {"number": "1", "name": "Ctenóforos", "classes": []}],
    }
    (d / "fichas.json").write_text(json.dumps(fichas, ensure_ascii=False), encoding="utf-8")
    (d / "gbif.json").write_text(json.dumps(gbif, ensure_ascii=False), encoding="utf-8")
    (d / "indice.json").write_text(json.dumps(index, ensure_ascii=False), encoding="utf-8")
    if review is not None:
        (staging / "review.json").write_text(
            json.dumps({"schema_version": 1, "fichas": review}), encoding="utf-8"
        )
    return staging


def _items(catalog: Path) -> dict[str, dict]:
    return {i["id"]: i for i in json.loads((catalog / "items.json").read_text("utf-8"))}


def _snapshot(catalog: Path) -> dict[str, bytes]:
    return {str(p.relative_to(catalog)): p.read_bytes() for p in catalog.rglob("*") if p.is_file()}


def test_helpers():
    assert slugify("Meandrina sp.") == "meandrina-sp"
    assert slugify("Anélidos") == "anelidos"
    assert split_answer("Meandrina sp.").epithet is None
    assert split_answer("Cestum veneris").epithet == "veneris"
    assert split_answer("Abc def ghi").epithet is None
    assert phylum_es("Porifera") == "Poríferos"
    assert phylum_es("PORIFERA ") == "Poríferos"
    assert phylum_es("") == ""
    assert phylum_es("Cnidarios") == "Cnidarios"
    assert phylum_es(None) is None
    assert doc_topic_from_source("Visu. Animales II. Ctenóforos, Platelmintos y Anélidos.pdf") == (
        "animales-ii", "Animales II: Ctenóforos, Platelmintos y Anélidos", 2)


def test_publish_basic(tmp_path):
    staging = make_staging(tmp_path)
    catalog = tmp_path / "catalog"
    rep = publish(staging, catalog)
    assert rep.ok, rep.errors
    assert (rep.exam, rep.problem) == (1, 2)
    items = _items(catalog)
    assert set(items) == {"cestum-veneris", "shistosoma-haematobium", "meandrina-sp"}
    cestum = items["cestum-veneris"]
    assert cestum["status"] == "exam"
    assert cestum["common_names_es"] == ["Cinturón de Venus", "cinta"]
    assert cestum["taxonomy"]["class"] == "Tentaculata"
    assert cestum["taxonomy_es"]["class"] == "Tentaculados"
    assert cestum["gbif_key"] == 222
    assert cestum["topic_ids"] == ["animales-ii-ctenoforos"]
    assert cestum["regions"] == ["andalucia"]
    assert "Extractor: aviso de prueba" in cestum["notes"]
    # Nunca se aplica la corrección de GBIF
    shis = items["shistosoma-haematobium"]
    assert shis["status"] == "problem"
    assert shis["answer"]["name"] == "Shistosoma haematobium"
    assert shis["problems"][0]["proposed_name"] == "Schistosoma haematobium"
    assert shis["gbif_key"] == 111
    mea = items["meandrina-sp"]
    assert mea["answer"] == {"name": "Meandrina sp.", "genus": "Meandrina", "epithet": None}

    topics = {t["id"]: t for t in json.loads((catalog / "topics.json").read_text("utf-8"))}
    assert topics["animales-ii"]["parent_id"] == "animales"
    assert topics["animales-ii-ctenoforos"]["order"] == 1
    assert topics["animales-ii-platelmintos"]["order"] == 2

    images = json.loads((catalog / "images.json").read_text("utf-8"))
    by_id = {i["id"]: i for i in images}
    a1, a2 = cestum["image_ids"]
    assert (by_id[a1]["width"], by_id[a1]["height"]) == (1280, 640)
    assert (by_id[a2]["width"], by_id[a2]["height"]) == (300, 200)
    with PILImage.open(catalog / by_id[a1]["file"]) as im:
        assert im.format == "JPEG" and im.mode == "RGB" and im.size == (1280, 640)
        assert im.info.get("progressive") and "exif" not in im.info
    # Duplicado exacto de a2 en meandrina: se conserva solo el primero
    assert len(mea["image_ids"]) == 1
    assert len(rep.exact_duplicates) == 1
    assert len(images) == 4

    assert (catalog / "schema/catalog.schema.json").is_file()
    assert (catalog / "schema/review.schema.json").is_file()
    assert json.loads((catalog / "confusions.json").read_text("utf-8")) == []
    md = (catalog / "PROBLEMAS.md").read_text("utf-8")
    assert "Shistosoma haematobium" in md and "Schistosoma haematobium" in md


def test_idempotent(tmp_path):
    staging = make_staging(tmp_path)
    catalog = tmp_path / "catalog"
    assert publish(staging, catalog).ok
    first = _snapshot(catalog)
    assert publish(staging, catalog).ok
    assert _snapshot(catalog) == first


def test_review_discard_override_and_extra_problems(tmp_path):
    fid = f"{DOC}-p"
    review = {
        f"{fid}007": {"ficha_id": f"{fid}007", "decision": "discard"},
        f"{fid}009": {"ficha_id": f"{fid}009", "answer_name": "Meandrina meandrites",
                      "decision": "exam"},
        f"{fid}005": {"ficha_id": f"{fid}005",
                      "extra_problems": [{"type": "disputed", "detail": "WoRMS"}],
                      "images": [{"file": "images/a2.png", "discard": True}]},
    }
    staging = make_staging(tmp_path, review)
    catalog = tmp_path / "catalog"
    rep = publish(staging, catalog)
    assert rep.ok, rep.errors
    assert rep.discarded == [f"{fid}007"]
    items = _items(catalog)
    assert set(items) == {"cestum-veneris", "meandrina-meandrites"}
    assert items["cestum-veneris"]["status"] == "problem"
    assert len(items["cestum-veneris"]["image_ids"]) == 1
    assert rep.discarded_images == ["images/a2.png"]
    mm = items["meandrina-meandrites"]
    assert mm["status"] == "exam"
    assert mm["answer"]["epithet"] == "meandrites"
    assert mm["name_in_source"] == "Meandrina sp."
    # c2 ya no es duplicado de a2 (a2 descartada) → 2 imágenes
    assert len(mm["image_ids"]) == 2
    # Las imágenes del item descartado no quedan en el catálogo
    assert not (catalog / "images/shistosoma-haematobium").exists()


def test_confusions_preserved(tmp_path):
    staging = make_staging(tmp_path)
    catalog = tmp_path / "catalog"
    catalog.mkdir()
    content = json.dumps(
        [{"id": "a--b", "items": ["cestum-veneris", "meandrina-sp"], "differences": "x",
          "tips": [], "origin": "manual"}],
        ensure_ascii=False,
    )
    (catalog / "confusions.json").write_text(content, encoding="utf-8")
    (catalog / "README.txt").write_text("mío", encoding="utf-8")
    assert publish(staging, catalog).ok
    assert (catalog / "confusions.json").read_text("utf-8") == content
    assert (catalog / "README.txt").read_text("utf-8") == "mío"


def test_integrity_failure_writes_nothing(tmp_path):
    staging = make_staging(tmp_path)
    catalog = tmp_path / "catalog"
    catalog.mkdir()
    (catalog / "confusions.json").write_text(
        json.dumps([{"id": "x", "items": ["cestum-veneris", "no-existe"]}]), encoding="utf-8"
    )
    rep = publish(staging, catalog)
    assert not rep.ok
    assert any("no-existe" in e for e in rep.errors)
    assert sorted(p.name for p in catalog.iterdir()) == ["confusions.json"]


def test_id_collision_is_error(tmp_path):
    fid = f"{DOC}-p009"
    staging = make_staging(
        tmp_path, {fid: {"ficha_id": fid, "answer_name": "Cestum veneris"}}
    )
    catalog = tmp_path / "catalog"
    rep = publish(staging, catalog)
    assert not rep.ok
    assert any("Colisión" in e and "cestum-veneris" in e for e in rep.errors)
    assert not catalog.exists()


def test_dry_run(tmp_path):
    staging = make_staging(tmp_path)
    catalog = tmp_path / "catalog"
    rep = publish(staging, catalog, dry_run=True)
    assert rep.ok and rep.exam == 1
    assert not catalog.exists()


def test_phylum_in_latin_is_published_in_spanish(tmp_path):
    staging = make_staging(tmp_path)
    for name in ("fichas.json", "indice.json"):
        path = staging / DOC / name
        path.write_text(path.read_text("utf-8").replace("Platelmintos", "Porifera"), "utf-8")
    catalog = tmp_path / "catalog"
    assert publish(staging, catalog).ok

    topics = {t["id"]: t for t in json.loads((catalog / "topics.json").read_text("utf-8"))}
    assert topics["animales-ii-poriferos"]["name"] == "Poríferos"
    assert "animales-ii-porifera" not in topics
    mea = _items(catalog)["meandrina-sp"]
    assert mea["topic_ids"] == ["animales-ii-poriferos"]
    assert mea["taxonomy_es"]["phylum"] == "Poríferos"


def test_phylum_in_latin_without_index(tmp_path):
    """Sin índice, el nombre de las fichas también se traduce (tema y taxonomía)."""
    staging = make_staging(tmp_path)
    (staging / DOC / "indice.json").unlink()
    path = staging / DOC / "fichas.json"
    path.write_text(path.read_text("utf-8").replace("Platelmintos", "PORIFERA"), "utf-8")
    catalog = tmp_path / "catalog"
    assert publish(staging, catalog).ok
    mea = _items(catalog)["meandrina-sp"]
    assert mea["taxonomy_es"]["phylum"] == "Poríferos"
    assert mea["topic_ids"] == ["animales-ii-poriferos"]
