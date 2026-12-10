import { StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, spacing } from '@/theme';

import { ChoiceCard } from './ChoiceCard';

interface Props {
  /** Comunidades disponibles en el catálogo, en su orden. */
  regions: readonly { id: string; name: string }[];
  /** Comunidades marcadas (se pueden marcar varias). */
  selectedIds: readonly string[];
  onToggle: (regionId: string) => void;
  /** Nombre accesible del grupo (la pregunta visible). */
  label: string;
}

/** Comunidades con casilla (el opositor puede presentarse a varias), como en el diseño. */
export function RegionPicker({ regions, selectedIds, onToggle, label }: Props) {
  return (
    <View style={styles.list} role="group" aria-label={label}>
      {regions.map((region) => (
        <ChoiceCard
          key={region.id}
          kind="checkbox"
          eyebrow="Comunidad autónoma"
          title={region.name}
          selected={selectedIds.includes(region.id)}
          onPress={() => onToggle(region.id)}
        />
      ))}
      <Text style={styles.soon}>Pronto llegarán más comunidades.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm, alignSelf: 'stretch' },
  soon: {
    fontFamily: fonts.body,
    fontSize: font.small,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
