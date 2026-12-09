# Análisis del material de estudio (Fase 1, primer vistazo)

Analizados: los 2 PDF de muestra de la academia (ECOEM).

| Documento | Páginas | Fichas de especie |
|---|---|---|
| Visu. Animales I. Poríferos y Cnidarios | 64 | 40 |
| Visu. Animales II. Ctenóforos, Platelmintos, Nematodos y Anélidos | 40 | 22 |

## 1. Estructura observada

- **PDF generado desde Word, con texto seleccionable.** No hace falta OCR en estas muestras.
- Formato horizontal (A4 apaisado), al estilo de una diapositiva.
- **Una especie por página** (en todas las fichas analizadas):
  - Arriba a la izquierda, el grupo: `1. Phylum Ctenóforos.`
  - A la derecha, la fotografía (normalmente 1, a veces 2).
  - Abajo a la izquierda, un bloque de texto muy regular:
    ```
    Nombre común: Cinturón de Venus
    Especie: Cestum veneris
    Familia: Céstidos
    Orden: Cestídeos
    Clase: Tentaculados
    ```
- Entre las fichas se repiten **páginas de índice** con el árbol taxonómico del tema (Phylum → Clase → Orden). Sirven para obtener el phylum y la jerarquía.
- Elementos que hay que ignorar: portada, aviso legal, logotipo, marca de agua y barras decorativas. Se pueden filtrar porque se repiten en todas las páginas (mismo objeto interno).

**Conclusión:** con este formato el importador puede ser casi automático. Basta con leer el bloque `Clave: valor` y la imagen grande de la página. La asociación foto ↔ especie es fiable porque hay una sola especie por página.

## 2. Problemas detectados (⚠️ importantes)

### 2.1 Erratas en los nombres científicos del propio material
Has dicho que en el examen no se admite ninguna errata. Sin embargo, el material tiene erratas:

| En el PDF | Nombre correcto |
|---|---|
| Shistosoma haematobium | *Schistosoma haematobium* |
| Trichinela spiralis | *Trichinella spiralis* |
| Fungia fugites | *Fungia fungites* |

También hay casos que no son un binomio limpio:
- `Clathrina (Leucoselenia) coriacea`: lleva un subgénero o sinónimo entre paréntesis.
- `Meandrina sp.`: no tiene epíteto, y tú has dicho que "sp." no vale.
- `Especie:Prostheceraeus vittatus`: le falta el espacio tras los dos puntos (esto no afecta, el importador lo tolera).

➡️ **Consecuencia:** no podemos fiarnos del nombre tal como viene en el documento. Cada nombre debe **validarse contra una referencia taxonómica** (ver pregunta R2) y pasar por un **revisor (curator)** antes de publicarse.

### 2.2 La taxonomía viene en español y "castellanizada"
En el material aparece `Familia: Céstidos` y `Orden: Cestídeos`, no los nombres latinos (*Cestidae*, *Cestida*). Para generar distractores eso no es un problema, pero conviene guardar **los dos**: el nombre latino oficial y el nombre en español que se usa en el temario.

### 2.3 Derechos de autor
Los PDF llevan el aviso *"Reservados todos los derechos… sin permiso escrito de ECOEM, S.A."*.
- Para **un prototipo local de uso personal**, usar este material para probar el importador es razonable.
- Para una **app pública o de pago**, **no se pueden usar ni estas fotos ni estos textos.** Que la academia sacara las fotos de internet no significa que no tengan dueño: cada foto tiene el autor que la hizo.
- Opción para el futuro: usar fotos con licencia libre (iNaturalist, Wikimedia Commons, GBIF, muchas bajo Creative Commons) o comprar bancos de imágenes. **Decisión (08/12/2026):** el proyecto es de uso personal, así que de momento no se guardan autor ni licencia. Si algún día se publica, habrá que sustituir las fotos.

### 2.4 Detalles técnicos del importador
- El tamaño de las fotos varía mucho, desde 300×300 hasta 1024×768 píxeles. Para saber cuál es "la foto" hay que mirar el tamaño con el que se muestra en la página, no su resolución.
- Algunas páginas tienen 2 fotos de la misma especie. Encaja con tu requisito de "varias fotos por especie".
- Algunos nombres de archivo tienen tildes (`Ctenóforos`, `Anélidos`). Hay que tratarlos bien en Windows.
- Tamaño: 35 MB y 79 MB. **GitHub no acepta archivos de más de 100 MB** y el repositorio crecería muy rápido. Los PDF originales no deberían ir en git (ver R6).

## 3. Lo que todavía no sabemos
- Si el resto de documentos (plantas, hongos, rocas, minerales, fósiles…) siguen el **mismo formato**. Las rocas y minerales casi seguro que tienen campos distintos (sin `Especie:`). **Necesito al menos un PDF de rocas o minerales y uno de fósiles.**
- Si algún documento tendrá varias especies por página.
