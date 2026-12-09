"""Configuración común de pytest para visu_importer."""

import os

import pytest


def pytest_configure(config):
    config.addinivalue_line(
        "markers", "network: test que accede a Internet (sólo con VISU_NETWORK=1)"
    )


def pytest_collection_modifyitems(config, items):
    if os.environ.get("VISU_NETWORK") == "1":
        return
    skip = pytest.mark.skip(reason="Test de red: exportar VISU_NETWORK=1 para ejecutarlo")
    for item in items:
        if "network" in item.keywords:
            item.add_marker(skip)
