# Importador VISU (PDF → catálogo)

Desde la raíz del repositorio, con el entorno `.venv` creado (`python -m venv .venv` y `.venv/bin/pip install -e "tools/importer[dev]"`).
En Windows, usa `.venv\Scripts\python` en lugar de `.venv/bin/python`.

```bash
# 1. Extraer fichas y fotos de los PDF → staging/<documento>/fichas.json + images/
.venv/bin/python -m visu_importer.extract_ecoem material/pdf --out staging

# 2. Validar los nombres con GBIF (usa internet y caché en tools/importer/cache/)
for d in staging/*/; do .venv/bin/python -m visu_importer.gbif validate $d/fichas.json --out $d/gbif.json; done

# 3. Revisar en el navegador (http://127.0.0.1:8765); guarda las decisiones en staging/review.json
.venv/bin/python -m visu_importer.review_app --staging staging --catalog catalog --port 8765

# 4. Publicar el catálogo limpio → catalog/ (también hay un botón en la página de revisión)
.venv/bin/python -m visu_importer.publish --staging staging --catalog catalog

# Tests
.venv/bin/python -m pytest tools/importer/tests -q      # VISU_NETWORK=1 para incluir el test con GBIF real
```

| Módulo | Qué hace |
|---|---|
| `extract_ecoem.py` | Lee el formato de las fichas de la academia (una especie por página) |
| `gbif.py` | Valida los nombres científicos contra GBIF |
| `models.py` | Modelos del catálogo y de la revisión (fuente única de verdad) |
| `rules.py` | Decide qué fichas van al examen y cuáles son casos problemáticos |
| `review_app.py` | Página web local de revisión |
| `publish.py` | Genera `catalog/` (JSON, fotos optimizadas, esquemas, `PROBLEMAS.md`) |
