import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, radius, spacing, touchMin } from '@/theme';

/** Comunidades autónomas, solo para mostrarlas. Las que no están en el catálogo salen desactivadas. */
const ALL_REGIONS: { id: string; name: string }[] = [
  { id: 'andalucia', name: 'Andalucía' },
  { id: 'aragon', name: 'Aragón' },
  { id: 'asturias', name: 'Principado de Asturias' },
  { id: 'baleares', name: 'Illes Balears' },
  { id: 'canarias', name: 'Canarias' },
  { id: 'cantabria', name: 'Cantabria' },
  { id: 'castilla-la-mancha', name: 'Castilla-La Mancha' },
  { id: 'castilla-y-leon', name: 'Castilla y León' },
  { id: 'cataluna', name: 'Cataluña' },
  { id: 'valencia', name: 'Comunitat Valenciana' },
  { id: 'extremadura', name: 'Extremadura' },
  { id: 'galicia', name: 'Galicia' },
  { id: 'madrid', name: 'Comunidad de Madrid' },
  { id: 'murcia', name: 'Región de Murcia' },
  { id: 'navarra', name: 'Comunidad Foral de Navarra' },
  { id: 'pais-vasco', name: 'País Vasco' },
  { id: 'la-rioja', name: 'La Rioja' },
  { id: 'ceuta', name: 'Ceuta' },
  { id: 'melilla', name: 'Melilla' },
];

interface Props {
  /** Ids de región disponibles en el catálogo. */
  availableIds: string[];
  onSelect: (regionId: string) => void;
}

export function RegionPicker({ availableIds, onSelect }: Props) {
  return (
    <View style={styles.list}>
      {ALL_REGIONS.map((region) => {
        const enabled = availableIds.includes(region.id);
        return (
          <Pressable
            key={region.id}
            disabled={!enabled}
            onPress={() => onSelect(region.id)}
            accessibilityRole="button"
            accessibilityState={{ disabled: !enabled }}
            style={({ pressed }) => [
              styles.row,
              !enabled && styles.rowDisabled,
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.name, !enabled && styles.nameDisabled]}>{region.name}</Text>
            <Text style={enabled ? styles.go : styles.soon}>
              {enabled ? '›' : 'próximamente'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  row: {
    minHeight: touchMin + 4,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowDisabled: { backgroundColor: colors.disabledSoft, borderColor: colors.disabledSoft },
  pressed: { opacity: 0.7 },
  name: { fontSize: font.body, fontFamily: fonts.body, color: colors.text },
  nameDisabled: { color: colors.disabled },
  go: { fontFamily: fonts.body, fontSize: font.title, color: colors.primary },
  soon: { fontSize: font.small, color: colors.textMuted, fontFamily: fonts.body },
});
