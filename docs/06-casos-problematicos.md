# Casos problemáticos (ejemplos para resolver más adelante)

**Decisión del 08/12/2026:**
- Todo nombre con cualquier problema queda **fuera de la lista de examen**. Se conserva en el catálogo con `status: "problem"` como ejemplo para diseñar soluciones.
- **No se aplica ninguna corrección automáticamente.**
- La lista que se actualiza sola, generada en cada publicación, está en `catalog/PROBLEMAS.md`.

## Tipos de problema detectados con el material de Animales I y II

### 1. Erratas en el temario (`typo_corrected`)
GBIF propone una corrección. Todavía no se aplica.

| Temario | Propuesta GBIF |
|---|---|
| Shistosoma haematobium | Schistosoma haematobium |
| Trichinela spiralis | Trichinella spiralis |
| Fungia fugites | Fungia fungites |
| Savaglia savaglia | Savalia savaglia (más bien una grafía antigua que una errata) |

### 2. Sinónimos: el temario usa un nombre antiguo (`synonym`)
| Temario | Nombre aceptado hoy (GBIF) |
|---|---|
| Pomatoceros triqueter | Spirobranchus triqueter |
| Pteroeides spinosum | Pteroeides griseum |
| Antipathes subpinnata | Antipathella subpinnata |

**Pregunta abierta:** en el examen, ¿cuenta el nombre de la lista oficial o el aceptado hoy?

### 3. Nombre no binomial (`name_modified`, `genus_only`)
- `Clathrina (Leucoselenia) coriacea`: lleva un subgénero o sinónimo entre paréntesis.
- `Meandrina sp.`: no tiene epíteto. **Sin decidir qué hacer.**

### 4. Discutido entre fuentes (`disputed`)
- `Anemonia sulcata`: GBIF lo acepta, pero WoRMS lo considera sinónimo de *Anemonia viridis*.

### 5. Taxonomía del temario incorrecta (`taxonomy_error`)
Este tipo de problema **no saca la especie del examen**, porque el nombre científico es correcto.
- *Lumbricus terrestris*: aparece en el orden "Sabélidos", también en el índice, pero no pertenece a ese orden.
- Inconsistencias entre ficha e índice: Hidroideo/Hidroideos, Turbelarios/Tubelarios, Arincobdelidos/Arinconbdelidos, la familia "Clathrinidaes" (errata) y "Actinarios" repetido en el índice.
- Las familias mezclan español y latín (*Céstidos* junto a *Spongiidae*). Por eso la taxonomía en latín se toma de GBIF.

## Ideas para resolverlos (sin decidir)
- Una lista oficial de referencia por comunidad, que sea la que manda sobre GBIF.
- Aceptar varios nombres válidos por especie, solo si el tribunal los admite.
- En el modo lección, enseñar *"en tu temario aparece X; el nombre aceptado hoy es Y"*.
