import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, spacing } from '@/theme';

import { heading } from './heading';

interface Props {
  title: string;
  /** Texto o acción a la derecha (p. ej. "Elige uno" o un botón). */
  right?: ReactNode;
}

/** Título de sección con un dato o acción a la derecha. */
export function SectionHead({ title, right }: Props) {
  return (
    <View style={styles.head}>
      <Text style={styles.title} {...heading(2)}>
        {title}
      </Text>
      {typeof right === 'string' ? <Text style={styles.right}>{right}</Text> : right}
    </View>
  );
}

const styles = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginTop: spacing.md,
  },
  title: { flex: 1, fontFamily: fonts.title, fontSize: font.large, color: colors.text },
  right: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.textMuted },
});
