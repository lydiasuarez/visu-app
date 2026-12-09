# Requisitos del proyecto VISU (borrador v0.1)

Leyenda: ✅ confirmado · 🟡 propuesta mía, pendiente de que la apruebes · ⏳ se decidirá más adelante

## 1. Visión
✅ Una app **móvil (iOS y Android)** para preparar el VISU de las oposiciones de Biología y Geología. Empieza por Andalucía, con varias comunidades en el futuro y quizá otras oposiciones con identificación visual (p. ej. cuadros en Historia).
✅ En el futuro tendrá muchos usuarios, base de datos, servidor y un modelo de pago.
✅ **Ahora:** todo en local, como prototipo.

## 2. Contenido
- ✅ Entran seres vivos, **rocas, minerales y fósiles**.
- ⏳ Microscopía o preparaciones: de momento no.
- ✅ En el examen solo se pide el nombre científico (binomio *Mus musculus*). Familia, orden, clase, nombre común, etc. se usan **para enseñar** (tras un fallo o en modo lección).
- 🟡 Para rocas y minerales, el "nombre a responder" es su nombre (p. ej. *Granito*, *Cuarzo*), sin género ni epíteto. **Los niveles 3 y 4 habrá que adaptarlos** (ver pregunta R1).
- ✅ Una especie puede tener **varias fotos**. En cada pregunta se muestra solo una, distinta si es posible.

## 3. Regiones (comunidades autónomas)
- ✅ Cada comunidad tiene su propia lista de especies.
- ✅ El usuario elige a qué comunidad (o comunidades) se presenta.
- ✅ En cada imagen se ve a qué comunidades pertenece esa especie (p. ej. etiquetas *Andalucía* · *Extremadura*).
- 🟡 **Mi propuesta a tu pregunta:** una especie existe **una sola vez** en el catálogo y lleva la lista de comunidades en las que aparece. No se duplica por comunidad.
  - Así, si un día te presentas a dos comunidades, se pueden mezclar sin trabajo extra, y el progreso con *Mus musculus* es uno solo aunque aparezca en las dos listas.
  - Al principio la app solo dejará elegir una comunidad. Mezclarlas es simplemente activarlo después.

## 4. Ejercicios
- ✅ Siempre: **foto → nombre**.
- ✅ Nivel 1: 4 opciones muy diferentes entre sí.
- ✅ Nivel 2: 4 opciones parecidas.
- ✅ Nivel 3: se da el género y hay que escribir el epíteto, o al revés. ⏳ Quién elige cuál se pregunta: se deja configurable.
- ✅ Nivel 4: escribir el binomio completo.
- ✅ **Corrección estricta:** cero erratas, sin sinónimos, sin subespecies, sin autor ni "sp.".
  - 🟡 Solo se perdonan cosas que no son ortografía: espacios de más al principio o al final, y las mayúsculas. (¿Debe la mayúscula del género contar como fallo? Ver R3.)
- 🟡 Se generan automáticamente con distractores según taxonomía (reino → clase → orden → familia → género) más una lista manual de "se confunden con".

## 5. Sesiones
- ✅ Primero por tema (Poríferos, Cnidarios…) y después mezclados, al estilo de las apps de oposiciones de Guardia Civil (tema a tema y luego "todo").
- ✅ Los niveles se desbloquean. Algunos podrán ser de pago en el futuro.
- ⏳ Regla concreta de desbloqueo (ver R4).

## 6. Aprendizaje
- ✅ Dominio por organismo **y** por nivel.
- ✅ Explicar el error: la respuesta correcta, sus diferencias con lo que elegiste y algún truco.
- ✅ Repetición espaciada y refuerzo.
- ⏳ Ajustes según el tiempo de estudio y la fecha del examen: más adelante.

## 7. Usuarios y roles
- ✅ **Opositor:** estudia.
- ✅ **Revisor (curator):** revisa lo importado y corrige nombres, fotos y asociaciones.
- ✅ **Reportar incidencias:** el opositor puede marcar "esta foto o este nombre está mal" desde la pregunta, como en Trivial/Preguntados. Las incidencias le llegan al revisor.
- ⏳ Administrador y pagos: más adelante.

## 8. Importación
- ✅ Solo PDF de momento (no PowerPoint).
- ✅ El formato real está analizado en `01-analisis-material.md`.
- ✅ Nada se publica sin pasar por revisión.
- ✅ Se guarda la procedencia: documento y página.

## 9. Técnica (🟡 propuesta, ver `03-preguntas-ronda-2.md`)
- **App móvil:** React Native con Expo (una sola base de código para iOS y Android, y se prueba en tu móvil con la app *Expo Go* sin publicar nada). Alternativa: Flutter.
- **Herramientas de contenido** (importador y revisión): Python, en tu Windows.
- **Datos en el prototipo:** el catálogo en JSON dentro del repositorio, empaquetado con la app. El progreso del usuario se guarda **en el propio móvil** (SQLite del teléfono).
- **Futuro:** servidor FastAPI con base de datos, cuentas de usuario y sincronización del progreso. La lógica (generar preguntas, corregir, repetición espaciada) se escribe separada del almacenamiento para no tener que reescribirla.
- ✅ **Uso personal:** de momento no se guardan autor ni licencia de las imágenes (se añadirá si la app se publica).
- ✅ **Validación de nombres con GBIF** al importar (gratuito, sin registro).
