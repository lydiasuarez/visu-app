import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { fichas } from '@/components/format';
import type { IconName } from '@/components/Icon';
import { goBack } from '@/components/navigation';
import { NavRow } from '@/components/NavRow';
import { PageIntro } from '@/components/PageIntro';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { SegmentedControl } from '@/components/SegmentedControl';
import { examItems, getCatalog } from '@/core';
import { atlasGroups, atlasSections, blockOf, topicLabel, type AtlasSort } from '@/core/atlas';
import { BLOCK_ICONS } from '@/features/recursos/blocks';
import { openSheet, openTopic } from '@/features/recursos/navigation';
import { SpeciesGrid } from '@/features/recursos/SpeciesGrid';
import { useStudy } from '@/session/store';
import { colors, font, fonts, spacing } from '@/theme';

const SORTS = [
  { value: 'az', label: 'A–Z' },
  { value: 'class', label: 'Por clase' },
] as const satisfies readonly { value: AtlasSort; label: string }[];

const TONES = ['primary', 'accent', 'warm'] as const;

/**
 * Un tema del atlas. El bloque entero (p. ej. Animales) muestra sus grupos;
 * un grupo muestra la cuadrícula de fichas, en orden alfabético o por clase.
 */
export default function AtlasTopicScreen() {
  const { topicId } = useLocalSearchParams<{ topicId: string }>();
  const { regionIds } = useStudy();
  const catalog = getCatalog();
  const topic = catalog.topics.find((t) => t.id === topicId);
  const [sort, setSort] = useState<AtlasSort>('az');

  const groups = useMemo(
    () => (topic && topic.parent_id === null ? atlasGroups(catalog, topic.id, regionIds) : []),
    [catalog, topic, regionIds],
  );
  const items = useMemo(
    () => (topic ? examItems(catalog, { regionIds, topicId: topic.id }) : []),
    [catalog, topic, regionIds],
  );
  const sections = useMemo(() => atlasSections(items, sort), [items, sort]);

  const back = () => goBack('/recursos');
  if (!topic) {
    return (
      <Screen title="Recursos" onBack={back}>
        <Text style={styles.empty}>No se ha encontrado este tema.</Text>
      </Screen>
    );
  }

  const block = blockOf(topic);
  const blockName = block?.name ?? topic.name;
  const icon: IconName = block ? BLOCK_ICONS[block.id] : 'study';

  if (groups.length > 0) {
    return (
      <Screen title={blockName} onBack={back}>
        <PageIntro
          eyebrow={`Recursos · ${blockName}`}
          title="Elige un grupo"
          text="Consulta las fichas siguiendo la organización del temario."
        />
        <View style={styles.list}>
          {groups.map((g, i) => (
            <NavRow
              key={g.topic.id}
              title={g.title}
              detail={[g.detail, fichas(g.count)].filter(Boolean).join(' · ')}
              icon={icon}
              tone={TONES[i % TONES.length]}
              onPress={() => openTopic(g.topic.id)}
            />
          ))}
        </View>
      </Screen>
    );
  }

  const label = topicLabel(topic);
  return (
    <Screen title={blockName} onBack={back}>
      <PageIntro eyebrow={fichas(items.length)} title={label.detail ?? label.title} />
      {items.length === 0 ? (
        <Text style={styles.empty}>Todavía no hay fichas de este tema en tus comunidades.</Text>
      ) : (
        <>
          <SegmentedControl
            label="Ordenar fichas"
            options={SORTS}
            value={sort}
            onChange={setSort}
          />
          {sections.map((s) => (
            <View key={s.title ?? 'az'} style={styles.list}>
              {s.title && <SectionHead title={s.title} right={fichas(s.items.length)} />}
              <SpeciesGrid items={s.items} onSelect={(item) => openSheet(item.id)} />
            </View>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.md },
  empty: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
});
