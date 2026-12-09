# Preguntas, ronda 2

> Igual que antes: responde debajo de cada **Respuesta:**. Puedes poner `PENDIENTE` o `DECIDE TÚ`.
> Antes lee `01-analisis-material.md` y `02-requisitos.md`.

---

### R1 ⭐ Rocas, minerales y fósiles en los niveles 3 y 4
Un mineral (*Cuarzo*) o una roca (*Granito*) no tienen género ni epíteto. Propongo:
- Niveles 1 y 2: igual que con los seres vivos (4 opciones).
- Nivel 3: escribir el nombre con alguna ayuda (p. ej. la primera letra o el número de letras: `C _ _ _ _ _`).
- Nivel 4: escribir el nombre completo.
- Fósiles: ¿se pide el nombre científico del organismo (*Paradoxides* sp.…) o algo más, como la era?
¿Te parece bien? ¿Cómo se pide la respuesta de rocas, minerales y fósiles en el examen?

**Respuesta:**


### R2 ⭐ Validar los nombres científicos (esto era la antigua pregunta C2, explicada mejor)
En tu material hay erratas (*Shistosoma* en vez de *Schistosoma*, *Trichinela* en vez de *Trichinella*). Como en el examen no se admite ninguna errata, la app **no puede enseñar un nombre mal escrito**.

Existe una base de datos mundial y gratuita de nombres científicos, **GBIF** (y también *Catalogue of Life*). La propuesta:
- Al importar, el programa le pregunta a GBIF por cada nombre: "¿existe *Shistosoma haematobium*?". GBIF responde algo como "no; quizá quieres decir *Schistosoma haematobium*, familia Schistosomatidae, orden…".
- El revisor ve el aviso y acepta la corrección.
- De paso se rellenan solos los nombres latinos de familia, orden, clase, phylum y reino.
- Esto solo usa internet **al importar**, en tu ordenador. La app del móvil no lo necesita.

¿Te parece bien usarlo?

**Respuesta:**


### R3 Mayúsculas al escribir
En el examen escribir `mus musculus` (sin mayúscula en el género) o `Mus Musculus` (con mayúscula en el epíteto), ¿es fallo?
Opciones: **Es fallo** / **Se acepta pero se avisa** / **Se acepta sin más**

**Respuesta:**


### R4 Desbloqueo de niveles
Mi propuesta (inspirada en apps de oposiciones):
- El nivel 1 está siempre abierto.
- El nivel N+1 **de un tema** se desbloquea cuando dominas el nivel N en, por ejemplo, el 80 % de las especies de ese tema.
- Cada especie tiene su dominio en cada nivel: aunque desbloquees el nivel 4, las especies que no domines en el nivel 2 te siguen saliendo en el 2 para reforzar.
- En el futuro, opción de pago para desbloquear los niveles sin esperar.
¿Te parece bien? ¿Qué porcentaje?

**Respuesta:**


### R5 ⭐ Orden de trabajo (era la antigua C1, explicada mejor)
Tenemos dos piezas grandes:
- **A. El importador:** convierte los PDF en el catálogo de especies.
- **B. La app de estudio:** las preguntas, los niveles y el progreso.

Opción 1, la que recomiendo: **primero B en pequeño**. Escribo a mano unas 15 especies sacadas de tus PDF y construimos la app que pregunta con ellas. Así ves pronto algo funcionando en el móvil y comprobamos que la estructura de datos sirve. Después hacemos el importador para meter el resto.

Opción 2: **primero A**. Importamos todo y luego hacemos la app. Tardarías más en ver algo funcionando.

**Respuesta:**


### R6 Dónde guardar las fotos y los PDF
- El código, el catálogo (JSON) y las fotos ya optimizadas para móvil → en git. ✅
- Los **PDF originales** (35 MB y 79 MB, y habrá muchos más) → propongo una carpeta `material/` **fuera de git**. GitHub no acepta archivos de más de 100 MB, el repositorio crecería muchísimo y además son material con derechos de la academia. ¿De acuerdo?
- ¿El repositorio de GitHub será **privado**? Debería serlo, porque llevará fotos del material de la academia.

**Respuesta:**


### R7 Tecnología móvil
Propongo **React Native con Expo**:
- Un solo código para iOS y Android.
- Lo pruebas en tu móvil escaneando un QR con la app *Expo Go*, sin publicarla en las tiendas y sin necesitar un Mac para iOS.
- Se escribe en TypeScript, distinto de Python, pero te lo iré explicando.

Alternativa: **Flutter** (lenguaje Dart), igual de válido.
¿Te parece bien Expo? ¿Tienes un móvil Android, un iPhone o los dos para probar?

**Respuesta:**


### R8 Revisor (curator) e incidencias en el prototipo
En local no hay servidor, así que propongo:
- La herramienta de revisión es **web y local en tu Windows**: abres el navegador y ves cada ficha importada con su foto para aceptarla o corregirla.
- En el móvil ya existe el botón "Reportar un problema". En el prototipo los reportes se guardan en el teléfono y se pueden exportar a un archivo. Cuando haya servidor, le llegarán al revisor automáticamente.
¿De acuerdo? En el futuro, ¿quiénes serán los revisores: tú, otros opositores de confianza, profesores…?

**Respuesta:**


### R9 Nombre común y textos en español
El material trae nombre común y la taxonomía en español (*Céstidos*, *Cidípedos*). Propongo guardar los dos: el nombre latino oficial (*Cestidae*) y el nombre en español del temario. En las explicaciones, ¿cuál prefieres mostrar? ¿Los dos?

**Respuesta:**


### R10 ⭐ Más muestras
Para cerrar el modelo de datos necesito ver el formato de otros bloques. Sube, si puedes:
- 1 PDF de **plantas** u **hongos**
- 1 PDF de **rocas** o **minerales**
- 1 PDF de **fósiles**

¿Hay más bloques que los que he nombrado? ¿Cuál es la lista completa de temas del VISU?

**Respuesta:**


### R11 Explicaciones de "cómo distinguirlas"
El material trae taxonomía, pero no trucos para diferenciar especies parecidas. ¿Quién los escribirá?
- (a) Tú o el revisor, a mano.
- (b) Generados con IA y revisados después por el revisor.
- (c) Ambas.

**Respuesta:**
