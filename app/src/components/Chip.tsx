import { StyleSheet, Text, View } from 'react-native';

import { border, colors, font, fonts, radius, spacing } from '@/theme';

type Tone = 'light' | 'accent' | 'warm';

interface Props {
  label: string;
  /** light: verde suave; accent: rosa; warm: amarillo. */
  tone?: Tone;
  /** Texto en mayúsculas (solo visual: el lector de pantalla lee el texto normal). */
  uppercase?: boolean;
}

/** Etiqueta pequeña e informativa (región, nivel, estado…). No se pulsa: las acciones van en botones. */
export function Chip({ label, tone = 'light', uppercase }: Props) {
  return (
    <View style={[styles.chip, toneStyles[tone]]}>
      <Text style={[styles.text, textStyles[tone], uppercase && styles.uppercase]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    borderWidth: border.regular,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  text: { fontSize: font.small, fontFamily: fonts.black },
  uppercase: { textTransform: 'uppercase', letterSpacing: 0.5 },
});

const toneStyles = StyleSheet.create({
  light: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primaryBorder,
  },
  accent: { backgroundColor: colors.accentSoft, borderColor: colors.accent },
  warm: { backgroundColor: colors.warmSoft, borderColor: colors.warmBorder },
});

const textStyles = StyleSheet.create({
  light: { color: colors.primaryInk },
  accent: { color: colors.accentInk },
  warm: { color: colors.warmInk },
});
