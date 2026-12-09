"""Tests del validador de nombres GBIF (HTTP simulado con httpx.MockTransport)."""

import json

import httpx
import pytest

from visu_importer import gbif
from visu_importer.gbif import GbifClient, clean_name, validate_name

ANIMAL = {
    "kingdom": "Animalia",
    "phylum": "Phylum",
    "class": "Clase",
    "order": "Orden",
    "family": "Familia",
}


def sp(key, name, status="ACCEPTED", match_type="EXACT", rank="SPECIES", **extra):
    rec = {
        "usageKey": key,
        "canonicalName": name,
        "scientificName": name,
        "rank": rank,
        "status": status,
        "matchType": match_type,
        "confidence": 99,
        "genus": name.split()[0],
        **ANIMAL,
    }
    rec.update(extra)
    return rec


HIGHERRANK = {
    "usageKey": 1,
    "canonicalName": "Animalia",
    "rank": "KINGDOM",
    "status": "ACCEPTED",
    "matchType": "HIGHERRANK",
    "confidence": 99,
    "kingdom": "Animalia",
}

MATCHES = {
    "Aurelia aurita": sp(10, "Aurelia aurita"),
    "Trichinela spiralis": sp(11, "Trichinella spiralis", match_type="FUZZY"),
    "Shistosoma haematobium": {
        **HIGHERRANK,
        "alternatives": [
            sp(12, "Schistosoma haematobium", match_type="FUZZY", confidence=1),
            sp(13, "Schistosoma haemotobium", match_type="FUZZY", confidence=1),
            sp(14, "Animalia", rank="SPECIES"),
        ],
    },
    "Pomatoceros triqueter": sp(20, "Pomatoceros triqueter", status="SYNONYM", acceptedUsageKey=21),
    "Meandrina": sp(30, "Meandrina", rank="GENUS"),
    "Xyzzia foobar": dict(HIGHERRANK),
    "Fooa barus": {
        **HIGHERRANK,
        "alternatives": [
            sp(40, "Fooa barum", match_type="FUZZY"),
            sp(41, "Fooa barua", match_type="FUZZY"),
        ],
    },
    "Abcdia haematobium": dict(HIGHERRANK),
    "Clathrina coriacea": sp(50, "Clathrina coriacea"),
}

SPECIES = {
    21: {
        "key": 21,
        "canonicalName": "Spirobranchus triqueter",
        "rank": "SPECIES",
        "taxonomicStatus": "ACCEPTED",
        "genus": "Spirobranchus",
        **ANIMAL,
    }
}

SEARCH = {
    "haematobium": [
        {
            "key": 60,
            "nubKey": 60,
            "canonicalName": "Distoma haematobium",
            "rank": "SPECIES",
            "taxonomicStatus": "ACCEPTED",
            "kingdom": "Animalia",
        },
        {
            "key": 61,
            "nubKey": 61,
            "canonicalName": "Abcdea haematobium",
            "rank": "SPECIES",
            "taxonomicStatus": "ACCEPTED",
            "kingdom": "Animalia",
            **ANIMAL,
            "genus": "Abcdea",
        },
    ],
    "foobar": [],
}


def handler(request: httpx.Request) -> httpx.Response:
    assert request.headers["User-Agent"] == "visu-importer/0.1"
    path = request.url.path
    if path == "/v1/species/match":
        name = request.url.params["name"]
        return httpx.Response(200, json=MATCHES.get(name, dict(HIGHERRANK)))
    if path == "/v1/species/search":
        return httpx.Response(200, json={"results": SEARCH.get(request.url.params["q"], [])})
    if path.startswith("/v1/species/"):
        key = int(path.rsplit("/", 1)[1])
        if key in SPECIES:
            return httpx.Response(200, json=SPECIES[key])
        return httpx.Response(404)
    return httpx.Response(400)


@pytest.fixture
def client(tmp_path):
    return GbifClient(
        cache_path=tmp_path / "gbif.json", transport=httpx.MockTransport(handler), sleep=0
    )


# --- Limpieza --------------------------------------------------------------


@pytest.mark.parametrize(
    ("raw", "cleaned", "genus_only"),
    [
        ("Clathrina (Leucoselenia) coriacea", "Clathrina coriacea", False),
        ("  Aurelia   aurita ", "Aurelia aurita", False),
        ("Meandrina sp.", "Meandrina", True),
        ("Meandrina spp.", "Meandrina", True),
        ("Meandrina", "Meandrina", True),
        ("aurelia Aurita", "Aurelia aurita", False),
        ("Pomatoceros triqueter (Linnaeus, 1758)", "Pomatoceros triqueter", False),
        ("Aurelia cf. aurita", "Aurelia aurita", False),
    ],
)
def test_clean_name(raw, cleaned, genus_only):
    got, got_genus_only, _notes = clean_name(raw)
    assert got == cleaned
    assert got_genus_only is genus_only


# --- Estados ---------------------------------------------------------------


def test_ok(client):
    r = validate_name("Aurelia aurita", client=client)
    assert r.status == "ok"
    assert r.proposed_name == "Aurelia aurita"
    assert (r.genus, r.specific_epithet) == ("Aurelia", "aurita")
    assert r.gbif_key == 10 and r.accepted_key == 10
    assert r.taxonomy["family"] == "Familia"
    assert r.match_type == "EXACT"


def test_ok_after_cleaning_subgenus(client):
    r = validate_name("Clathrina (Leucoselenia) coriacea", client=client)
    assert r.status == "ok"
    assert r.cleaned_name == "Clathrina coriacea"
    assert any("paréntesis" in n for n in r.notes)


def test_corrected_fuzzy(client):
    r = validate_name("Trichinela spiralis", client=client)
    assert r.status == "corrected"
    assert r.proposed_name == "Trichinella spiralis"
    assert "Errata probable: 'Trichinela' → 'Trichinella'" in r.notes


def test_corrected_from_alternatives(client):
    r = validate_name("Shistosoma haematobium", client=client)
    assert r.status == "corrected"
    assert r.proposed_name == "Schistosoma haematobium"
    assert r.gbif_key == 12
    assert "alternativas" in r.match_type
    assert "Errata probable: 'Shistosoma' → 'Schistosoma'" in r.notes


def test_corrected_from_epithet_search(client):
    r = validate_name("Abcdia haematobium", client=client)
    assert r.status == "corrected"
    assert r.proposed_name == "Abcdea haematobium"
    assert "epíteto" in r.match_type


def test_synonym(client):
    r = validate_name("Pomatoceros triqueter", client=client)
    assert r.status == "synonym"
    assert r.proposed_name == "Spirobranchus triqueter"
    assert r.gbif_key == 20 and r.accepted_key == 21
    assert r.genus == "Spirobranchus"
    assert any("sinónimo" in n for n in r.notes)


def test_genus_only(client):
    r = validate_name("Meandrina sp.", client=client)
    assert r.status == "genus_only"
    assert r.proposed_name is None
    assert r.genus == "Meandrina"


def test_not_found(client):
    r = validate_name("Xyzzia foobar", client=client)
    assert r.status == "not_found"
    assert r.proposed_name is None


def test_ambiguous(client):
    r = validate_name("Fooa barus", client=client)
    assert r.status == "ambiguous"
    assert set(r.alternatives) == {"Fooa barum", "Fooa barua"}
    assert r.proposed_name is None


# --- Caché y CLI -----------------------------------------------------------


def test_cache_avoids_repeated_requests(tmp_path):
    calls = []

    def counting(request):
        calls.append(str(request.url))
        return handler(request)

    path = tmp_path / "gbif.json"
    c1 = GbifClient(cache_path=path, transport=httpx.MockTransport(counting), sleep=0)
    validate_name("Aurelia aurita", client=c1)
    assert len(calls) == 1
    c2 = GbifClient(cache_path=path, transport=httpx.MockTransport(counting), sleep=0)
    validate_name("Aurelia aurita", client=c2)
    assert len(calls) == 1
    assert json.loads(path.read_text(encoding="utf-8"))


def test_retry_once(tmp_path):
    attempts = []

    def flaky(request):
        attempts.append(1)
        if len(attempts) == 1:
            return httpx.Response(503)
        return handler(request)

    c = GbifClient(cache_path=None, transport=httpx.MockTransport(flaky), sleep=0)
    assert validate_name("Aurelia aurita", client=c).status == "ok"
    assert len(attempts) == 2


def test_cli_validate(tmp_path, client, monkeypatch, capsys):
    monkeypatch.setattr(gbif, "_default_client", client)
    fichas = tmp_path / "fichas.json"
    fichas.write_text(
        json.dumps(
            [
                {"id": "f1", "species_raw": "Trichinela spiralis"},
                {"id": "f2", "species_raw": "Aurelia aurita"},
            ]
        ),
        encoding="utf-8",
    )
    out = tmp_path / "validation.json"
    assert gbif.main(["validate", str(fichas), "--out", str(out)]) == 0
    data = json.loads(out.read_text(encoding="utf-8"))
    assert [d["ficha_id"] for d in data] == ["f1", "f2"]
    assert data[0]["status"] == "corrected"
    assert "corrected: 1" in capsys.readouterr().out


# --- Red real --------------------------------------------------------------


@pytest.mark.network
def test_live_gbif(tmp_path):
    c = GbifClient(cache_path=tmp_path / "gbif.json")
    assert validate_name("Shistosoma haematobium", client=c).proposed_name == (
        "Schistosoma haematobium"
    )
    syn = validate_name("Pomatoceros triqueter", client=c)
    assert syn.status == "synonym" and syn.proposed_name == "Spirobranchus triqueter"
    assert validate_name("Meandrina sp.", client=c).status == "genus_only"
