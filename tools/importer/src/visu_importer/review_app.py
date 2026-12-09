"""Herramienta web local para revisar las fichas de staging antes de publicar.

Uso:
    python -m visu_importer.review_app --staging staging --catalog catalog --port 8765

Sólo escucha en 127.0.0.1. Las decisiones se guardan en staging/review.json (escritura atómica)
y nunca se aplica ninguna corrección automáticamente: el revisor decide.
"""

from __future__ import annotations

import argparse
import importlib.util
import json
import os
import subprocess
import sys
import tempfile
import threading
from datetime import UTC, datetime
from pathlib import Path
from typing import Any, get_args

from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles

from .models import FichaReview, ProblemType, ReviewFile
from .rules import decide_status

STATIC_DIR = Path(__file__).parent / "review_static"
PUBLISH_MODULE = "visu_importer.publish"


# ---------------------------------------------------------------- acceso a staging


def _read_json(path: Path) -> Any:
    return json.loads(path.read_text(encoding="utf-8"))


def load_review(staging: Path) -> ReviewFile:
    path = staging / "review.json"
    if not path.exists():
        return ReviewFile()
    return ReviewFile.model_validate(_read_json(path))


def save_review_atomic(staging: Path, review: ReviewFile) -> None:
    """Escribe review.json en un temporal del mismo directorio y lo sustituye de golpe."""
    path = staging / "review.json"
    data = json.dumps(review.model_dump(mode="json", by_alias=True), ensure_ascii=False, indent=2)
    fd, tmp = tempfile.mkstemp(dir=staging, prefix=".review.", suffix=".tmp")
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            fh.write(data + "\n")
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp, path)
    except BaseException:
        Path(tmp).unlink(missing_ok=True)
        raise


def load_documents(staging: Path) -> list[dict[str, Any]]:
    """Devuelve [{doc_slug, fichas, gbif_by_id}] para cada subdirectorio con fichas.json."""
    docs = []
    for d in sorted(p for p in staging.iterdir() if p.is_dir()):
        fichas_path = d / "fichas.json"
        if not fichas_path.exists():
            continue
        gbif_path = d / "gbif.json"
        gbif = _read_json(gbif_path) if gbif_path.exists() else []
        docs.append(
            {
                "doc_slug": d.name,
                "fichas": _read_json(fichas_path),
                "gbif_by_id": {g["ficha_id"]: g for g in gbif},
            }
        )
    return docs


def _status_payload(gbif: dict[str, Any] | None, review: FichaReview | None) -> dict[str, Any]:
    status, problems = decide_status(gbif, review)
    return {
        "status": status if status is not None else "discarded",
        "problems": [p.model_dump(mode="json") for p in problems],
    }


# ---------------------------------------------------------------- aplicación


def create_app(staging: Path, catalog: Path) -> FastAPI:
    staging = staging.resolve()
    catalog = catalog.resolve()
    lock = threading.Lock()
    app = FastAPI(title="VISU · revisión de fichas")

    def find_ficha(ficha_id: str) -> tuple[dict[str, Any], dict[str, Any] | None] | None:
        for doc in load_documents(staging):
            for f in doc["fichas"]:
                if f["id"] == ficha_id:
                    return f, doc["gbif_by_id"].get(ficha_id)
        return None

    @app.get("/", include_in_schema=False)
    def index() -> RedirectResponse:
        return RedirectResponse("/static/index.html")

    @app.get("/api/meta")
    def meta() -> dict[str, Any]:
        return {
            "problem_types": list(get_args(ProblemType)),
            "staging": str(staging),
            "catalog": str(catalog),
        }

    @app.get("/api/fichas")
    def list_fichas() -> list[dict[str, Any]]:
        review = load_review(staging)
        out = []
        for doc in load_documents(staging):
            slug = doc["doc_slug"]
            for f in doc["fichas"]:
                gbif = doc["gbif_by_id"].get(f["id"])
                saved = review.fichas.get(f["id"])
                current = saved or FichaReview(ficha_id=f["id"])
                out.append(
                    {
                        "doc_slug": slug,
                        "ficha": f,
                        "gbif": gbif,
                        "review": current.model_dump(mode="json"),
                        "reviewed": saved is not None and saved.reviewed_at is not None,
                        "has_review_entry": saved is not None,
                        "image_urls": [f"/images/{slug}/{img['file']}" for img in f["images"]],
                        **_status_payload(gbif, saved),
                    }
                )
        return out

    @app.get("/images/{doc_slug}/{file:path}")
    def get_image(doc_slug: str, file: str) -> FileResponse:
        target = (staging / doc_slug / file).resolve()
        doc_dir = (staging / doc_slug).resolve()
        if (
            not target.is_relative_to(staging)
            or not target.is_relative_to(doc_dir)
            or doc_dir == staging
            or not target.is_file()
        ):
            raise HTTPException(status_code=404, detail="Imagen no encontrada")
        return FileResponse(target)

    @app.put("/api/review/{ficha_id}")
    def put_review(ficha_id: str, body: FichaReview) -> dict[str, Any]:
        if body.ficha_id != ficha_id:
            raise HTTPException(422, detail="ficha_id del cuerpo no coincide con la URL")
        found = find_ficha(ficha_id)
        if found is None:
            raise HTTPException(404, detail=f"Ficha desconocida: {ficha_id}")
        ficha, gbif = found
        valid_files = {img["file"] for img in ficha["images"]}
        bad = [d.file for d in body.images if d.file not in valid_files]
        if bad:
            raise HTTPException(422, detail=f"Imágenes que no son de esta ficha: {bad}")
        if body.answer_name is not None:
            body.answer_name = body.answer_name.strip() or None
        body.reviewed_at = datetime.now(UTC).isoformat(timespec="seconds")
        with lock:
            review = load_review(staging)
            review.fichas[ficha_id] = body
            save_review_atomic(staging, review)
        return {"review": body.model_dump(mode="json"), **_status_payload(gbif, body)}

    @app.post("/api/preview/{ficha_id}")
    def preview(ficha_id: str, body: FichaReview) -> dict[str, Any]:
        """Calcula el estado de un borrador sin guardarlo (para verlo en vivo en la interfaz)."""
        found = find_ficha(ficha_id)
        if found is None:
            raise HTTPException(404, detail=f"Ficha desconocida: {ficha_id}")
        return _status_payload(found[1], body)

    @app.post("/api/publish")
    def publish() -> dict[str, Any]:
        if importlib.util.find_spec(PUBLISH_MODULE) is None:
            return {
                "ok": False,
                "exit_code": None,
                "stdout": "",
                "stderr": f"El módulo {PUBLISH_MODULE} todavía no existe; no se puede publicar.",
            }
        cmd = [
            sys.executable,
            "-m",
            PUBLISH_MODULE,
            "--staging",
            str(staging),
            "--catalog",
            str(catalog),
        ]
        try:
            proc = subprocess.run(cmd, check=False, capture_output=True, text=True, timeout=600)
        except subprocess.TimeoutExpired:
            return {"ok": False, "exit_code": None, "stdout": "", "stderr": "Tiempo agotado"}
        return {
            "ok": proc.returncode == 0,
            "exit_code": proc.returncode,
            "stdout": proc.stdout,
            "stderr": proc.stderr,
            "command": " ".join(cmd),
        }

    app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")
    return app


def main(argv: list[str] | None = None) -> None:
    import uvicorn

    ap = argparse.ArgumentParser(description="Revisión local de fichas VISU")
    ap.add_argument("--staging", type=Path, default=Path("staging"))
    ap.add_argument("--catalog", type=Path, default=Path("catalog"))
    ap.add_argument("--port", type=int, default=8765)
    args = ap.parse_args(argv)
    if not args.staging.is_dir():
        ap.error(f"No existe el directorio de staging: {args.staging}")
    app = create_app(args.staging, args.catalog)
    print(f"Revisión VISU en http://127.0.0.1:{args.port}/  (Ctrl+C para salir)", flush=True)
    uvicorn.run(app, host="127.0.0.1", port=args.port, log_level="warning")


if __name__ == "__main__":
    main()
