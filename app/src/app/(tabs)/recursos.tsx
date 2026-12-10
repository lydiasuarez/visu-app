import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { commonNames } from '@/components/format';
import { PageIntro } from '@/components/PageIntro';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { examItems, getCatalog } from '@/core';
import { atlasBlocks, searchItems } from '@/core/atlas';
import { BlockCard } from '@/features/recursos/BlockCard';
import { chunk, fichas } from '@/features/recursos/blocks';
import { openSheet, openTopic } from '@/features/recursos/navigation';
import { SearchBox } from '@/features/recursos/SearchBox';
import { SpeciesRow } from '@/features/recursos/SpeciesRow';
import { useStudy } from '@/session/store';
import { colors, font, fonts, spacing } from '@/theme';

/** Pestaña Recursos: buscador y bloques del temario (atlas de fichas). */
export default function ResourcesScreen() {
  const { regionIds } = useStudy();
  const catalog = getCatalog();
  const blocks = useMemo(() => atlasBlocks(catalog, regionIds), [catalog, regionIds]);
  const pool = useMemo(() => examItems(catalog, { regionIds }), [catalog, regionIds]);
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchItems(pool, query), [pool, query]);
  const searching = query.trim() !== '';

  return (
    <Screen title="Recursos" inTabs>
      <PageIntro
        eyebrow="Tu biblioteca visual"
        title="Todo el temario"
        text="Consulta las fichas de cada especie, con sus fotos y su taxonomía, organizadas por temas."
      />
      <SearchBox value={query} onChange={setQuery} placeholder="Buscar especie o grupo…" />

      {searching ? (
        <>
          <SectionHead title="Resultados" right={fichas(results.length)} />
          {results.length === 0 ? (
            <Text style={styles.empty}>
              No hay ninguna ficha que coincida con «{query.trim()}».
            </Text>
          ) : (
            <View style={styles.list}>
              {results.map((item) => (
                <SpeciesRow
                  key={item.id}
                  item={item}
                  detail={commonNames(item) || undefined}
                  onPress={() => openSheet(item.id)}
                />
              ))}
            </View>
          )}
        </>
      ) : (
        <>
          <SectionHead title="Explora por bloques" right={fichas(pool.length)} />
          <View style={styles.list}>
            {chunk(blocks, 2).map((row) => (
              <View key={row[0].id} style={styles.row}>
                {row.map((block) => (
                  <BlockCard
                    key={block.id}
                    block={block}
                    onPress={() => block.topicId && openTopic(block.topicId)}
                  />
                ))}
              </View>
            ))}
          </View>
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  empty: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
});
