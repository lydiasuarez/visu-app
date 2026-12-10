import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, lineHeight, overline, spacing } from '@/theme';

import { heading } from './heading';

type Tone = 'primary' | 'accent' | 'lilac' | 'correct' | 'neutral';

interface Props {
  eyebrow: string;
  title: string;
  text?: string;
  /** Centrado y con un icono encima (cabeceras de resumen, Premium…). */
  align?: 'start' | 'center';
  badge?: ReactNode;
  /** Color del antetítulo. */
  tone?: Tone;
}

/** Cabecera de página del diseño: antetítulo de color, título grande y una línea de ayuda. */
export function PageIntro({
  eyebrow,
  title,
  text,
  align = 'start',
  badge,
  tone = 'primary',
}: Props) {
  const center = align === 'center';
  return (
    <View style={[styles.intro, center && styles.center]}>
      {badge && <View style={styles.badge}>{badge}</View>}
      <Text style={[styles.eyebrow, { color: EYEBROW[tone] }]}>{eyebrow}</Text>
      <Text style={[styles.title, center && styles.titleCenter]} {...heading(2)}>
        {title}
      </Text>
      {text && <Text style={[styles.text, center && styles.textCenter]}>{text}</Text>}
    </View>
  );
}

const EYEBROW: Record<Tone, string> = {
  primary: colors.primaryInk,
  accent: colors.accentInk,
  lilac: colors.lilacInk,
  correct: colors.correct,
  neutral: colors.textMuted,
};

const styles = StyleSheet.create({
  intro: { gap: spacing.xs },
  center: { alignItems: 'center', paddingVertical: spacing.md },
  badge: { marginBottom: spacing.sm },
  eyebrow: { ...overline, fontFamily: fonts.black },
  title: { fontFamily: fonts.titleBold, fontSize: font.heading, color: colors.text },
  text: {
    fontFamily: fonts.body,
    fontSize: font.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
  },
  // Cabecera centrada (Figma): título más grande y detalle pequeño.
  titleCenter: { fontSize: font.hero, textAlign: 'center' },
  textCenter: { fontSize: font.small, lineHeight: lineHeight.small, textAlign: 'center' },
});
