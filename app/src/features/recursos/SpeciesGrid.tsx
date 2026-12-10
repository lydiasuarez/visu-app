import { StyleSheet, View } from 'react-native';

import type { Item } from '@/core/types';
import { spacing } from '@/theme';

import { chunk } from './blocks';
import { SpeciesTile } from './SpeciesTile';

interface Props {
  items: readonly Item[];
  onSelect: (item: Item) => void;
}

/** Cuadrícula de fichas a dos columnas (la última fila, si queda una sola, no se estira). */
export function SpeciesGrid({ items, onSelect }: Props) {
  return (
    <View style={styles.grid}>
      {chunk(items, 2).map((row) => (
        <View key={row[0].id} style={styles.row}>
          {row.map((item) => (
            <SpeciesTile key={item.id} item={item} onPress={() => onSelect(item)} />
          ))}
          {row.length === 1 && <View style={styles.spacer} />}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { gap: spacing.md },
  row: { flexDirection: 'row', gap: spacing.md },
  spacer: { flex: 1 },
});
