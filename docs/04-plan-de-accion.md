# Plan de acción (v1, 08/12/2026)

Regla: cada paso termina con una **comprobación** que haces tú. No se pasa al siguiente sin superarla.

## Cambio respecto a la propuesta R5
Antes proponía escribir a mano unas 15 especies y empezar por la app. Tras analizar los PDF **cambio de opinión**: el formato es tan regular que un importador básico es poco trabajo y nos da **62 especies reales** desde el principio. Además, las erratas del material (*Shistosoma*, *Trichinela*…) obligan a validar los nombres antes de construir nada encima.

Prueba hecha con GBIF (gratuito y sin registro):
- `Trichinela spiralis` → *Trichinella spiralis* (Trichinellidae, Nematoda) ✅
- `Fungia fugites` → *Fungia fungites* (Fungiidae, Cnidaria) ✅
- `Shistosoma haematobium` → no hay coincidencia directa, pero la primera alternativa que propone es *Schistosoma haematobium*. ⚠️ Por eso hace falta la revisión.

---

## Etapa 1. Catálogo real (Python, en el ordenador)

| Paso | Qué se hace | Comprobación |
|---|---|---|
| **1.1** | **Modelo de datos v0**: documento y esquemas JSON de `Organismo`, `Foto`, `Tema`, `Región` y la procedencia. | Lo revisas y apruebas. |
| **1.2** | **Extractor del formato ECOEM**: PDF → fichas (nombre, taxonomía en español, nombre común, tema) + fotos recortadas + documento y página. | Salen las 62 fichas, cada una con su foto. Informe de las que fallen. |
| **1.3** | **Validación con GBIF**: nombre canónico, taxonomía en latín (reino → género) y avisos (errata, "sp.", paréntesis, no encontrado). | Las erratas conocidas aparecen marcadas con la corrección propuesta. |
| **1.4** | **Revisión mínima**: una página web local que muestra cada ficha con su foto y sus avisos. Botones para aceptar, corregir o descartar → catálogo publicado (`catalog/*.json`). | Revisas las 62 fichas y queda un catálogo limpio. |
| **1.5** | **Fotos optimizadas para el móvil** (tamaño y peso reducidos) y detección de duplicados. | El catálogo con sus fotos ocupa poco y no tiene fotos repetidas. |

## Etapa 2. App móvil mínima

| Paso | Qué se hace | Comprobación |
|---|---|---|
| 2.1 | Proyecto Expo (React Native) que lee el catálogo empaquetado. Funciona sin conexión. | La abres en tu móvil con Expo Go. |
| 2.2 | Elegir región (Andalucía) → elegir tema → **Nivel 1** (4 opciones muy diferentes). | Puedes hacer un test real. |

## Etapa 3. Motor de ejercicios completo
| 3.1 | Generador de distractores por cercanía taxonómica → **Nivel 2**. | Las opciones son "parecidas". |
| 3.2 | Corrector estricto de nombres → **Niveles 3 y 4**. | Batería de pruebas automáticas con casos de erratas. |

## Etapa 4. Progreso
| 4.1 | Registro de respuestas en el móvil y dominio por especie y nivel. | Las estadísticas cuadran con lo que has respondido. |
| 4.2 | Desbloqueo de niveles por tema y sesiones mezcladas ("todos los temas"). | |

## Etapa 5. Aprender de los errores
| 5.1 | Ficha de la especie tras un fallo (taxonomía, nombre común). | |
| 5.2 | Pares de confusión y diferencias ("la confundiste con X porque…"). | |
| 5.3 | Botón "Reportar un problema" (guardado local y exportable). | |

## Etapa 6. Repetición espaciada (FSRS) y refuerzo

## Etapa 7. Nuevos bloques: plantas, hongos, rocas, minerales y fósiles
Depende de que me pases muestras (R10). Seguramente harán falta extractores nuevos y adaptar los niveles 3 y 4 (R1).

## Futuro (no ahora)
Servidor (FastAPI) con base de datos, cuentas, sincronización, roles en el servidor, pagos, varias comunidades combinadas y otras oposiciones.

---

## Preguntas pendientes y cuándo hacen falta
| Pregunta | Necesaria en |
|---|---|
| R9 Taxonomía en latín y/o en español | 1.1 (propongo guardar las dos) |
| R6 Repositorio privado y PDF fuera de git | antes del primer commit |
| R7 Móvil para pruebas (Android, iPhone o los dos) | 2.1 |
| R3 Mayúsculas | 3.2 |
| R4 Regla de desbloqueo | 4.2 |
| R11 Quién escribe los trucos | 5.2 |
| R1, R10 Rocas, minerales y fósiles | Etapa 7 |
