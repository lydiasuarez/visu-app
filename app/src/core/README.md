# core: lógica de la app (TypeScript puro)

Sin React ni Expo: solo funciones que se pueden probar con tests. La interfaz (`src/app`, `src/components`) importa **únicamente** desde `src/core/index.ts`.

## API (contrato entre la lógica y las pantallas)

```ts
// catálogo
getCatalog(): Catalog                                  // catálogo empaquetado (src/catalog/generated.ts)
getImageSource(imageId: string): ImageSourcePropType   // para <Image source=…>
examItems(catalog, { regionId, topicId? }): Item[]     // solo status "exam"; topicId incluye los subtemas
topicTree(catalog, regionIds?): TopicNode[]            // { topic, children, examCount }

// ejercicios
buildChoiceQuestion(catalog, item, level: 1|2, pool: Item[], rng?): ChoiceQuestion
buildSession(catalog, { regionId, topicId?, level, size }, rng?): Question[]
checkChoice(q: ChoiceQuestion, chosenItemId): boolean

// explicaciones
explainMistake(catalog, correctId, chosenId): Explanation
//   → { correct: Item, chosen: Item, sharedRank: 'genus'|'family'|'order'|'class'|'phylum'|'kingdom'|null,
//       differences: string[], confusion?: Confusion }
```

## Distractores
- **Nivel 1 (fácil):** de grupos lo más lejanos posible. Primero otro phylum; si no hay, otra clase, y así sucesivamente. Los 3 distractores, además, distintos entre sí en el grupo superior siempre que se pueda.
- **Nivel 2 (intermedio):** lo más cercanos posible. Primero los pares de `confusions`, luego el mismo género, la misma familia, el mismo orden, la misma clase y el mismo phylum.
- Todos salen de `pool`, la lista de examen de la región. Los distractores pueden ser de otros temas de la misma región, pero **nunca** se usan items `problem`.
- La comparación taxonómica usa `taxonomy` (latín, GBIF). Si falta, se usa `taxonomy_es`.
