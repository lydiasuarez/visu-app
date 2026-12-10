import { StyleSheet, Text, View } from 'react-native';

import type { TaxonomyRow } from '@/core/atlas';
import { border, colors, font, fonts, spacing } from '@/theme';

interface Props {
  rows: readonly TaxonomyRow[];
}

const DOT = 8;
const LINE = 2;

/** Taxonomía en vertical (reino → género): latín en cursiva y, debajo, el nombre en español. */
export function TaxonomyTree({ rows }: Props) {
  return (
    <View style={styles.tree}>
      {rows.map((r, i) => (
        <View key={r.rank} style={[styles.row, i === rows.length - 1 && styles.last]}>
          <View style={styles.dot} />
          <Text style={styles.label}>{r.label}</Text>
          <View style={styles.values}>
            {r.latin && <Text style={styles.latin}>{r.latin}</Text>}
            {r.spanish && r.spanish !== r.latin && <Text style={styles.spanish}>{r.spanish}</Text>}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tree: {
    marginLeft: DOT / 2,
    paddingLeft: spacing.lg,
    borderLeftWidth: LINE,
    borderLeftColor: colors.primaryBorder,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: border.thin,
    borderBottomColor: colors.border,
  },
  last: { borderBottomWidth: 0 },
  dot: {
    position: 'absolute',
    left: -(spacing.lg + DOT / 2 + LINE / 2),
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: colors.correctBorder,
  },
  label: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  values: { flex: 1, alignItems: 'flex-end' },
  latin: { fontFamily: fonts.italic, fontSize: font.body, color: colors.text },
  spanish: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
