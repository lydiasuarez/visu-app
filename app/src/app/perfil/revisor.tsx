import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { heading } from '@/components/heading';
import { IconTile } from '@/components/IconTile';
import { goBack } from '@/components/navigation';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import {
  border,
  colors,
  font,
  fonts,
  lineHeight,
  overline,
  radius,
  solidShadow,
  spacing,
} from '@/theme';

type Filter = 'new' | 'review' | 'resolved';

const FILTERS: readonly { value: Filter; label: string }[] = [
  { value: 'new', label: 'Nuevas' },
  { value: 'review', label: 'En revisión' },
  { value: 'resolved', label: 'Resueltas' },
];

const EMPTY: Record<Filter, string> = {
  new: 'No hay incidencias por revisar',
  review: 'No hay incidencias en revisión',
  resolved: 'Todavía no hay incidencias resueltas',
};

const back = () => goBack('/perfil');

/**
 * Bandeja del revisor. Aún no hay servidor que recoja los avisos, así que
 * siempre está vacía: se muestra la estructura, sin incidencias inventadas.
 */
export default function CuratorScreen() {
  const [filter, setFilter] = useState<Filter>('new');

  return (
    <Screen title="Panel del revisor" onBack={back}>
      <View style={styles.intro}>
        <View style={styles.introText}>
          <Text style={styles.eyebrow}>Bandeja de calidad</Text>
          <Text style={styles.title} {...heading(2)}>
            Incidencias
          </Text>
        </View>
        <View>
          <Chip label="0 nuevas" />
        </View>
      </View>

      <SegmentedControl
        label="Estado de las incidencias"
        options={FILTERS}
        value={filter}
        onChange={setFilter}
      />

      {/* La bandeja vacía ocupa el resto de la pantalla, con el aviso en el centro. */}
      <View style={styles.emptyArea}>
        <View style={styles.empty}>
          <IconTile icon="shield" size={64} />
          <Text style={styles.emptyTitle}>{EMPTY[filter]}</Text>
          <Text style={styles.emptyText}>
            Cuando alguien avise de un error en una foto o en una ficha, aparecerá aquí para
            revisarlo.
          </Text>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.md },
  introText: { flex: 1, gap: spacing.xs },
  eyebrow: { ...overline, color: colors.primaryInk },
  title: {
    fontFamily: fonts.titleBold,
    fontSize: font.display,
    color: colors.text,
  },
  emptyArea: { flex: 1, justifyContent: 'center', paddingBottom: spacing.xxl },
  empty: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    borderRadius: radius.xl,
    borderWidth: border.regular,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(5),
  },
  emptyTitle: {
    fontFamily: fonts.title,
    fontSize: font.large,
    color: colors.text,
    textAlign: 'center',
  },
  emptyText: {
    fontFamily: fonts.body,
    fontSize: font.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
