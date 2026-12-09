# Modelo de datos v0 (paso 1.1). Pendiente de tu aprobación

## Idea general: tres zonas separadas

```
 PDF ──► [1] STAGING ──revisión──► [2] CATÁLOGO ──empaquetado──► APP MÓVIL ──► [3] PROGRESO
        (datos en bruto,          (contenido limpio,             (solo lee)    (en el móvil:
         fuera de git)             en git, JSON)                                SQLite)
```

1. **Staging** (`staging/`, fuera de git): lo que sale del importador tal cual, más los avisos de GBIF. Se puede borrar y regenerar en cualquier momento.
2. **Catálogo** (`catalog/`, en git): solo contenido **revisado**. Es lo único que ve la app.
3. **Progreso** (en el móvil): respuestas, dominio e incidencias de cada usuario. Nunca se mezcla con el catálogo.

**Por qué así:**
- Volver a importar un PDF no estropea lo que ya revisaste.
- El catálogo de mañana irá a una base de datos sin tocar el progreso, y viceversa.

## [2] Catálogo

### `Item`: lo que hay que identificar
Lo llamo *Item* y no *Organismo* porque también habrá rocas, minerales y fósiles.

```jsonc
{
  "id": "cestum-veneris",            // identificador estable (del nombre aceptado)
  "kind": "species",                 // species | mineral | rock | fossil
  "answer": {                        // lo que se pide en el examen
    "name": "Cestum veneris",
    "genus": "Cestum",               // solo species/fossil
    "epithet": "veneris"
  },
  "common_names_es": ["Cinturón de Venus"],
  "taxonomy": {                      // latín, de GBIF → para generar distractores
    "kingdom": "Animalia", "phylum": "Ctenophora", "class": "Tentaculata",
    "order": "Cestida", "family": "Cestidae", "genus": "Cestum"
  },
  "taxonomy_es": {                   // tal como viene en el temario → para enseñar
    "phylum": "Ctenóforos", "class": "Tentaculados",
    "order": "Cestídeos", "family": "Céstidos"
  },
  "gbif_key": 2264845,
  "topic_ids": ["animales-2-ctenoforos"],
  "regions": ["andalucia"],          // en qué comunidades entra
  "sources": [{ "file": "Visu. Animales II….pdf", "page": 7 }],
  "previous_names": ["Shistosoma haematobium"]  // cómo venía en el material (si se corrigió)
}
```

- Las **rocas y minerales** solo usan `answer.name` y no tienen `taxonomy`. Más adelante tendrán sus propios campos (tipo de roca, sistema cristalino…) cuando vea su material.
- Guardo `previous_names` para poder explicar: *"en tu temario aparece como Shistosoma, pero el nombre correcto es Schistosoma"*.

### `Image`
```jsonc
{
  "id": "img-3fa9c1d2",              // a partir del hash del contenido → detecta duplicados exactos
  "item_id": "cestum-veneris",
  "file": "images/cestum-veneris/img-3fa9c1d2.jpg",
  "width": 1024, "height": 768,
  "phash": "c3d1…",                  // "huella visual" → detecta fotos casi iguales
  "source": { "file": "Visu. Animales II….pdf", "page": 7 }
}
```

### `Topic`: tema o bloque de estudio
```jsonc
{ "id": "animales-2-ctenoforos", "name": "Ctenóforos", "block": "animales",
  "parent_id": "animales-2", "order": 1 }
```
Los temas forman un árbol: *Animales → Animales II → Ctenóforos*. Así se puede estudiar un tema concreto, todo un bloque o todo mezclado (al estilo Guardia Civil).

### `Region`
```jsonc
{ "id": "andalucia", "name": "Andalucía" }
```

### `Confusion`: especies que se confunden
```jsonc
{
  "id": "sabella-pavonina--sabella-spallanzanii",
  "items": ["sabella-pavonina", "sabella-spallanzanii"],
  "differences": "S. spallanzanii tiene la corona de tentáculos en espiral…",
  "tips": ["Espiral = spallanzanii"],
  "origin": "manual"                 // manual | detected (a partir de los fallos de usuarios)
}
```
Los distractores del **nivel 2** salen de dos sitios: la taxonomía (mismo género → misma familia → mismo orden…) **más** estas confusiones explícitas, que tienen prioridad.

### Archivos
```
catalog/
  schema_version.json
  regions.json
  topics.json
  items.json          (un archivo por bloque si crece: items-animales.json…)
  confusions.json
  images/<item_id>/<image_id>.jpg
```

## [3] Progreso (en el móvil, SQLite)

| Tabla | Qué guarda |
|---|---|
| `attempt` | Cada respuesta: item, foto mostrada, nivel, opciones mostradas, lo que respondiste, si acertaste, qué item elegiste (→ **confusiones reales**), tiempo de respuesta, fecha y sesión. Solo se añaden filas, nunca se borran. |
| `mastery` | Una fila por **item × nivel**: dominio, estado de repetición espaciada (estabilidad, dificultad, próxima revisión), aciertos seguidos y fallos. |
| `report` | Incidencias: item, foto, tipo (foto errónea, nombre erróneo, otro), texto, fecha y estado. |
| `settings` | Regiones elegidas, niveles desbloqueados, preferencias. |

- `mastery` se puede recalcular entera a partir de `attempt`. Por eso `attempt` es la fuente de verdad: si cambiamos el algoritmo de repetición espaciada, no se pierde nada.
- Todas las tablas tienen `user_id` desde ya, aunque ahora solo haya un usuario. Así, el día que haya servidor, el paso a varios usuarios es directo.

## Una sola definición para Python y para la app
Los modelos se definen **una vez** en Python (Pydantic). De ahí se generan:
- un **JSON Schema**, que valida el catálogo antes de publicarlo;
- los **tipos de TypeScript** para la app.

Así el importador y la app no pueden desincronizarse.

## Flujo de publicación
```
staging/<doc>/fichas.json  +  staging/<doc>/gbif.json        (automático)
                 │
                 ▼
staging/review.json   ← decisiones del revisor: aceptar / corregir nombre / descartar foto
                 │       (se conservan aunque vuelvas a importar)
                 ▼
catalog/*.json + catalog/images/   (publicar = validar con el esquema + escribir)
```

## Decisiones (08/12/2026)
- ✅ Todo el material actual es de **Andalucía**.
- ✅ Se guarda **toda la información** de cada especie (nombre común, taxonomía del temario y de GBIF, procedencia, avisos), aunque solo se pregunte el nombre científico.
- ✅ Cada `Item` tiene un `status`: `exam` (entra en los ejercicios) o `problem` (queda como caso de ejemplo y no se pregunta). Ver `06-casos-problematicos.md`.
- ✅ Se mantiene el nombre interno *Item*.
- Código: `tools/importer/src/visu_importer/models.py` (modelos) y `rules.py` (regla exam/problem).
