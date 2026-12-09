"""Tests de la herramienta web de revisión (staging sintético en tmp)."""

from __future__ import annotations

import json
import os
import subprocess
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from visu_importer import review_app
from visu_importer.review_app import create_app

DOC = "doc-a"


def _ficha(fid: str, name: str, warnings: list[str] | None = None) -> dict:
    return {
        "id": fid,
        "source_file": "Doc A.pdf",
        "page": 3,
        "group_header": "1. Phylum X.",
        "phylum_es": "X",
        "common_name": None,
        "species_raw": name,
        "family_es": None,
        "order_es": None,
        "class_es": None,
        "images": [
            {
                "file": f"images/{fid}_1.png",
                "width_px": 10,
                "height_px": 10,
                "bbox": [0, 0, 1, 1],
                "sha256": "0" * 64,
            }
        ],
        "warnings": warnings or [],
    }


def _gbif(fid: str, name: str, status: str = "ok", proposed: str | None = None) -> dict:
    return {
        "ficha_id": fid,
        "input_name": name,
        "cleaned_name": name,
        "status": status,
        "proposed_name": proposed or name,
        "taxonomy": {"kingdom": "Animalia"},
        "alternatives": [],
        "notes": [],
    }


@pytest.fixture
def staging(tmp_path: Path) -> Path:
    st = tmp_path / "staging"
    d = st / DOC
    (d / "images").mkdir(parents=True)
    fichas = [_ficha("a-p001", "Mus musculus"), _ficha("a-p002", "Musx musculus", ["aviso"])]
    gbif = [
        _gbif("a-p001", "Mus musculus"),
        _gbif("a-p002", "Musx musculus", "corrected", "Mus musculus"),
    ]
    (d / "fichas.json").write_text(json.dumps(fichas), encoding="utf-8")
    (d / "gbif.json").write_text(json.dumps(gbif), encoding="utf-8")
    for f in fichas:
        (d / f["images"][0]["file"]).write_bytes(b"\x89PNGfake")
    review = {
        "schema_version": 1,
        "fichas": {
            "otra-ficha": {
                "ficha_id": "otra-ficha",
                "decision": "auto",
                "answer_name": None,
                "extra_problems": [
                    {"type": "disputed", "detail": "manual", "proposed_name": "Foo bar"}
                ],
                "images": [],
                "comment": "conservar",
                "reviewed_at": None,
            }
        },
    }
    (st / "review.json").write_text(json.dumps(review), encoding="utf-8")
    (tmp_path / "secret.txt").write_text("secreto", encoding="utf-8")
    return st


@pytest.fixture
def client(staging: Path, tmp_path: Path) -> TestClient:
    return TestClient(create_app(staging, tmp_path / "catalog"))


def test_list_fichas(client: TestClient) -> None:
    data = client.get("/api/fichas").json()
    assert [d["ficha"]["id"] for d in data] == ["a-p001", "a-p002"]
    a, b = data
    assert a["status"] == "exam" and a["problems"] == []
    assert b["status"] == "problem" and b["problems"][0]["type"] == "typo_corrected"
    assert a["reviewed"] is False and a["review"]["decision"] == "auto"
    assert a["image_urls"] == [f"/images/{DOC}/images/a-p001_1.png"]
    assert client.get(a["image_urls"][0]).content == b"\x89PNGfake"


def test_save_review_preserves_others_and_is_atomic(
    client: TestClient, staging: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    replaced: list[tuple[str, str]] = []
    real_replace = os.replace

    def spy(src, dst):
        replaced.append((str(src), str(dst)))
        real_replace(src, dst)

    monkeypatch.setattr(review_app.os, "replace", spy)
    body = {
        "ficha_id": "a-p002",
        "decision": "exam",
        "answer_name": "  Mus musculus ",
        "images": [{"file": "images/a-p002_1.png", "discard": True}],
        "comment": "forzado",
    }
    r = client.put("/api/review/a-p002", json=body)
    assert r.status_code == 200, r.text
    out = r.json()
    assert out["status"] == "exam"
    assert out["review"]["answer_name"] == "Mus musculus"
    assert out["review"]["reviewed_at"].endswith("+00:00")

    assert len(replaced) == 1 and replaced[0][1] == str(staging / "review.json")
    assert replaced[0][0] != replaced[0][1]
    assert not list(staging.glob(".review.*"))

    saved = json.loads((staging / "review.json").read_text(encoding="utf-8"))
    assert saved["fichas"]["otra-ficha"]["comment"] == "conservar"
    assert saved["fichas"]["otra-ficha"]["extra_problems"][0]["proposed_name"] == "Foo bar"
    assert saved["fichas"]["a-p002"]["decision"] == "exam"

    listed = {d["ficha"]["id"]: d for d in client.get("/api/fichas").json()}
    assert listed["a-p002"]["reviewed"] is True and listed["a-p002"]["status"] == "exam"


def test_discard_and_manual_problem(client: TestClient) -> None:
    r = client.put("/api/review/a-p001", json={"ficha_id": "a-p001", "decision": "discard"})
    assert r.json()["status"] == "discarded"
    body = {
        "ficha_id": "a-p001",
        "extra_problems": [{"type": "disputed", "detail": "WoRMS"}],
    }
    assert client.put("/api/review/a-p001", json=body).json()["status"] == "problem"
    body["extra_problems"][0]["type"] = "taxonomy_error"
    assert client.post("/api/preview/a-p001", json=body).json()["status"] == "exam"


@pytest.mark.parametrize(
    "body",
    [
        {"ficha_id": "a-p001", "decision": "maybe"},
        {"ficha_id": "a-p001", "unknown": 1},
        {"ficha_id": "a-p001", "extra_problems": [{"type": "nope", "detail": "x"}]},
        {"decision": "exam"},
        {"ficha_id": "a-p002", "decision": "exam"},  # no coincide con la URL
        {"ficha_id": "a-p001", "images": [{"file": "images/a-p002_1.png", "discard": True}]},
    ],
)
def test_invalid_body_422(client: TestClient, staging: Path, body: dict) -> None:
    before = (staging / "review.json").read_bytes()
    assert client.put("/api/review/a-p001", json=body).status_code == 422
    assert (staging / "review.json").read_bytes() == before


def test_unknown_ficha_404(client: TestClient) -> None:
    assert client.put("/api/review/zzz", json={"ficha_id": "zzz"}).status_code == 404


@pytest.mark.parametrize(
    "url",
    [
        f"/images/{DOC}/../../secret.txt",
        f"/images/{DOC}/%2e%2e/%2e%2e/secret.txt",
        f"/images/{DOC}/..%2F..%2Fsecret.txt",
        "/images/../secret.txt",
        "/images/..%2F/secret.txt",
        f"/images/{DOC}/fichas.json/../../../secret.txt",
        "/images/%2e%2e/secret.txt",
        f"/images/{DOC}/images/missing.png",
    ],
)
def test_path_traversal_blocked(client: TestClient, url: str) -> None:
    r = client.get(url)
    assert r.status_code == 404
    assert b"secreto" not in r.content


def test_image_symlink_outside_blocked(client: TestClient, staging: Path, tmp_path: Path) -> None:
    (staging / DOC / "images" / "link.png").symlink_to(tmp_path / "secret.txt")
    r = client.get(f"/images/{DOC}/images/link.png")
    assert r.status_code == 404


def test_publish_missing_module(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(review_app.importlib.util, "find_spec", lambda name: None)

    def boom(*a, **k):
        raise AssertionError("no debe lanzar el subproceso")

    monkeypatch.setattr(review_app.subprocess, "run", boom)
    r = client.post("/api/publish").json()
    assert r["ok"] is False and r["exit_code"] is None
    assert "visu_importer.publish" in r["stderr"]


def test_publish_runs_subprocess(
    client: TestClient, staging: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(review_app.importlib.util, "find_spec", lambda name: object())
    calls = []

    def fake_run(cmd, **kwargs):
        calls.append(cmd)
        return subprocess.CompletedProcess(cmd, 2, stdout="salida", stderr="error")

    monkeypatch.setattr(review_app.subprocess, "run", fake_run)
    r = client.post("/api/publish").json()
    assert r == {
        "ok": False,
        "exit_code": 2,
        "stdout": "salida",
        "stderr": "error",
        "command": r["command"],
    }
    cmd = calls[0]
    assert cmd[1:3] == ["-m", "visu_importer.publish"]
    assert cmd[cmd.index("--staging") + 1] == str(staging.resolve())


def test_static_index(client: TestClient) -> None:
    r = client.get("/")
    assert r.status_code == 200 and "VISU" in r.text
    assert client.get("/static/app.js").status_code == 200
