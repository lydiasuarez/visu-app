import { StyleSheet, View } from 'react-native';

import { spacing } from '@/theme';

import { ChoiceCard } from './ChoiceCard';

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
  /** Comunidades marcadas (se pueden marcar varias). */
  selectedIds: string[];
  onToggle: (regionId: string) => void;
  /** Nombre accesible del grupo (la pregunta visible). */
  label: string;
}

/** Lista de comunidades con casillas: el opositor puede presentarse a varias. */
export function RegionPicker({ availableIds, selectedIds, onToggle, label }: Props) {
  return (
    <View style={styles.list} role="group" aria-label={label}>
      {ALL_REGIONS.map((region) => (
        <ChoiceCard
          key={region.id}
          kind="checkbox"
          title={region.name}
          selected={selectedIds.includes(region.id)}
          locked={!availableIds.includes(region.id)}
          onPress={() => onToggle(region.id)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
});
