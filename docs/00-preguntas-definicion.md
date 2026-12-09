# Preguntas para definir el proyecto VISU

> Escribe tus respuestas debajo de cada pregunta, en la línea `**Respuesta:**`.
> Si no lo sabes o prefieres decidirlo más adelante, pon `PENDIENTE`.
> Si quieres que lo decida yo y te lo justifique, pon `DECIDE TÚ`.
> Las marcadas con ⭐ son las que más bloquean el avance.

---

## A. Sobre el VISU (para no inventar nada)

### A1 ⭐ ¿Qué entra en el VISU?
¿Solo seres vivos, o también rocas, minerales y fósiles? Esto cambia el modelo de datos: una roca o un mineral no tiene binomio (género + epíteto), y en un fósil podría interesar también la era o el periodo.
**Respuesta:**
si

### A2 ⭐ ¿Qué piden exactamente en la respuesta?
¿Solo el nombre científico (binomio)? ¿También familia, clase u otra categoría? ¿Nombre común? ¿Hay grupos en los que basta con el género?

**Respuesta:**
por ejemplo, para mus musculus solo hace falta decir mus musculus en el examen, pero cuando se equivoquen o quieran aprender una leccion si que podemos aportar mas infomracion/visualizacion para ayudar a los opositores

### A3 ¿Hay imágenes de microscopía o preparaciones?
Por ejemplo tejidos, protozoos, cortes histológicos… o solo fotografías de organismos completos.

**Respuesta:**
ahora mismo no lose, por ahora solo lo qu ehemos idcho

### A4 ¿Cómo es el formato del examen?
Número de imágenes, tiempo disponible, si es en papel o proyectado, cómo se puntúa. Sirve para crear más adelante un modo simulacro.

**Respuesta:**
son fotos reales de los animales/rocas/minerales etc

### A5 ⭐ ¿Existe una lista oficial o habitual de especies?
¿O la lista sale de tu material? ¿Cuántas especies hay más o menos (100, 500, 2000…)?

**Respuesta:**
si que existe, en anadalucia las que estan en andalucia, si por ejempo fueran as oposiciones de extreamdura pues mas especies de por ahi, por ahora vamos a hacer qu el usuario elija donde se presenta, y que esten bloqueados por region, mas adelante si se presenta a varias regiones podriamos utuilizar la base de datos relacional para unir ambas especies qu se enceunrten en andalucia y extremadura, por ahora seran independientes y no se podran mezclar, o si, que dices tu? lousyo es que aparezca arriba Adnaucia, o Extremadyra etc en la imagen que salgan para que el usuario lo sepa, o todas si aaparece en todas als que el usuario a seleccionado etc

### A6 ¿Cómo se corrige la escritura del nombre?
- ¿Se exige escribirlo exacto o se admiten erratas leves? ninguna errata, ademas eso es malo en la opo
- ¿Se aceptan sinónimos taxonómicos (nombres antiguos)? no, tiene que ser el nombre cientifico
- ¿Aparecen subespecies (trinomios, p. ej. *Parus major major*)? no, solo 2 nombres
- ¿Hay que poner el autor y el año (p. ej. *Mus musculus* Linnaeus, 1758)? no, solo Mus musculus
- ¿Se acepta "sp." (p. ej. *Quercus* sp.)?no

**Respuesta:**


### A7 ¿Hay algo más del VISU que deba saber?
Cualquier detalle del examen que no esté en las preguntas anteriores.

**Respuesta:**
pues no lo se, lo iremos describiendo poco a poco


---

## B. Sobre tu material de estudio

### B1 ¿Cuánto material tienes?
Número aproximado de documentos y tamaño total. ¿Es tuyo, de una academia o descargado de internet?

**Respuesta:**
es de una academia pero als fotos que ellos cogen son de internet asi que tampoco digamos que ellos tienen los derechos, nadie los tienen , primero vamos a crear un test y luego vemos como podremos comprar datos y demas para injectarlo en la opo

### B2 ⭐ ¿Cómo está organizado el material?
Por ejemplo: una diapositiva por especie con foto y nombre, varias fotos por página con su nombre debajo, láminas numeradas con las soluciones al final, tablas…
Puede haber varios formatos distintos; descríbelos todos.

👉 Lo ideal es que dejes 2 o 3 documentos representativos en `material/muestras/` (se excluirá de git).

**Respuesta:**
pues te voy a dubir agun archivo para que lo beas

### B3 ¿Hay PDF escaneados?
¿Algún PDF es una imagen escaneada (no se puede seleccionar el texto)? ¿Hay PowerPoint antiguos `.ppt` además de `.pptx`?

**Respuesta:**
pdf solo

### B4 ¿Qué información trae el material?
¿Solo el nombre científico? ¿También taxonomía (familia, orden…)? ¿Explicaciones o rasgos para distinguir especies?

**Respuesta:**
normalmente la imagen es el animal en si, y luego hay texto abajo con mas informacion, tipo:
2. Phylum Platelmintos.
Nombre común: Duela del hígado
Especie: Fasciola hepatica
Familia: Fasciólidos
Orden: Equinostómidos
Clase: Trematodos 
y la foto de Fasciola hepatica, aqui solo tendiran que decir 

### B5 ¿Las imágenes son solo para uso personal?
Si en el futuro la aplicación se compartiera, habría que registrar la licencia de cada imagen.

**Respuesta:**
si, maws tarde eso

---

## C. Decisiones técnicas

### C1 ⭐ ¿Adelantamos el motor de ejercicios al importador?
Propuesta: después de analizar el material y diseñar el modelo de datos, construir primero el motor de ejercicios con un catálogo pequeño hecho a mano (unas 20 especies). Así validamos el modelo de datos antes de construir el importador, que es la parte más compleja.
Opciones: **Sí** / **No, primero el importador** / **Otra**

**Respuesta:**
no entiendo esto, pero quiero que haya role como de curator y que el usuario pueda decir insidencias con algunas imagenes/cosas que esten erroneas como en un trivial en verdad , creo que era trviados o nos ela app donde podias reportar problemas

### C2 ¿Se puede usar internet durante la importación?
Para completar automáticamente la taxonomía con servicios como GBIF o Catalogue of Life. La aplicación seguiría funcionando sin conexión; solo el importador consultaría internet. Si no, la taxonomía tendría que salir de los documentos o introducirse a mano.

**Respuesta:**
no entiendo esto


### C3 ¿Qué tecnología prefieres?
Propuesta: backend en Python (FastAPI) y el importador también en Python (las mejores librerías de extracción de PDF/PPTX y OCR están en Python). Para la interfaz:
- (a) Web sencilla servida en localhost (recomendada: luego migra fácil).
- (b) Streamlit (muy rápido de hacer, pero limitado).
- (c) Aplicación de escritorio.

**Respuesta:**
piensa que eso va a ser principalmente apicacion de movil asi que lo que sea para movil, si quiero en las dos plataformas es mas complicado no? ademas que quiero quee ste mas optimizado para ovil

### C4 ¿SQLite o JSON para el progreso?
JSON va bien para el catálogo. Para el historial de respuestas, que crece sin parar, recomiendo SQLite: es un único archivo local, sin servidor que instalar. ¿Aceptas este matiz al "sin base de datos"?

**Respuesta:**
no entiendo de esto te lo dejo a ti 

### C5 ¿Un solo usuario o varios?

**Respuesta:**
hombre pues habra muchos usuarios utilizando en nun futuro. ademas que podriamos exterlo a varias provincias de espaa, o incluso a otras oposicoihnes como las de historia donde se utilizan cuadros para identificar pero eso en muuucho futuro

### C6 ¿En qué sistema la vas a ejecutar?
Windows, Mac, Linux o este devcontainer. Afecta a la instalación del OCR (Tesseract) y a dónde se guardan las imágenes.

**Respuesta:**
en el movil ios + android, en locla sera en un windows

### C7 ¿Dónde se guarda el contenido?
Propuesta: en git van el código y los esquemas de datos. Fuera de git, en una carpeta local, van las imágenes, el catálogo y el progreso (pesan mucho y son datos personales).

**Respuesta:**
el contenido e git si , por ahora todo en git, ya veremos en el futuro , tendremos base de datos, host y todo

---

## D. Lógica de aprendizaje

### D1 ¿Cómo se sube de nivel?
- ¿Basta con acertar N veces seguidas o lo decide la repetición espaciada?
- ¿Puedes elegir nivel libremente o los niveles se desbloquean?

**Respuesta:**
que se desbloqeueen /de pago tmb, tu dabes, mira otras apps de opositar como innotest 

### D2 En el nivel 3, ¿quién elige si se pregunta el género o el epíteto?
La aplicación al azar, tú al configurar la sesión, o según tus fallos.

**Respuesta:**
aun nose, vamos a dejarlo abierto por ahora, que todo se pueda y luego vemos como lo cerramos, pero lo suyo seria qeu el usuario eligiera la dificultad o que lo deslboqueara nose

### D3 ¿Cómo quieres organizar las sesiones?
¿Por grupo de estudio (solo aves, solo hongos…), mezcladas o ambas opciones?

**Respuesta:**
primero individuales y luego que se puedan mezclas como en las de guardia civil donde tiene la constitucion, a ley X y luego todas juntas

### D4 ¿Varias fotos por especie?
¿Quieres que una especie aparezca con fotos distintas en cada repaso para no memorizar una foto concreta? ¿Cuántas fotos suele haber por especie en tu material?

**Respuesta:**
solo una foto, y que cada especie puede terner mas de una foto obviamente para que no siempre salga la misma, aunqu al principio solo haya una

### D5 ¿Duración y frecuencia de estudio?
¿Cuánto tiempo al día piensas estudiar y cuánto falta para el examen? Sirve para ajustar la repetición espaciada.

**Respuesta:**
mm vale pero eso mas adelante, no le veo sentido a que sea ahora

---

## E. Otros

### E1 ¿Algo que quieras añadir o cambiar del planteamiento inicial?

**Respuesta:**

no