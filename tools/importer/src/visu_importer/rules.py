"""Reglas que deciden si una ficha entra en la lista de examen o queda como caso problemático.

Decisión del usuario (08/12/2026): todo nombre con cualquier problema queda FUERA de la lista de
examen y se conserva como ejemplo. No se aplica ninguna corrección automáticamente.
"""

from __future__ import annotations

from typing import Any

from .models import FichaReview, ItemStatus, Problem

# Problemas que NO sacan la ficha del examen (el nombre científico es correcto).
NON_BLOCKING = {"taxonomy_error"}


def problems_from_gbif(v: dict[str, Any]) -> list[Problem]:
    """Traduce un resultado de visu_importer.gbif (dict de NameValidation) a problemas."""
    status = v.get("status")
    proposed = v.get("proposed_name")
    detail = "; ".join(v.get("notes") or []) or f"GBIF: {status}"
    out: list[Problem] = []
    if status == "corrected":
        out.append(Problem(type="typo_corrected", detail=detail, proposed_name=proposed))
    elif status == "synonym":
        out.append(Problem(type="synonym", detail=detail, proposed_name=proposed))
    elif status == "genus_only":
        out.append(Problem(type="genus_only", detail=detail))
    elif status == "not_found":
        out.append(Problem(type="not_found", detail=detail))
    elif status == "ambiguous":
        out.append(Problem(type="ambiguous", detail=detail))
    elif status == "ok" and v.get("cleaned_name") != v.get("input_name"):
        out.append(
            Problem(
                type="name_modified",
                detail=f"El nombre del temario '{v.get('input_name')}' no es un binomio limpio; "
                f"limpio: '{v.get('cleaned_name')}'",
                proposed_name=v.get("cleaned_name"),
            )
        )
    return out


def decide_status(
    gbif: dict[str, Any] | None, review: FichaReview | None
) -> tuple[ItemStatus | None, list[Problem]]:
    """Devuelve (estado, problemas). Estado None = descartada por el revisor."""
    problems = problems_from_gbif(gbif) if gbif else [
        Problem(type="not_found", detail="Sin validación GBIF")
    ]
    if review:
        problems += review.extra_problems
        if review.decision == "discard":
            return None, problems
        if review.decision in ("exam", "problem"):
            return review.decision, problems
    blocking = [p for p in problems if p.type not in NON_BLOCKING]
    return ("problem" if blocking else "exam"), problems
