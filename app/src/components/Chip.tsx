import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, radius, spacing, touchMin } from '@/theme';

type Tone = 'light' | 'accent' | 'warm';

interface Props {
  label: string;
  /** light: verde suave; accent: rosa; warm: amarillo. */
  tone?: Tone;
  onPress?: () => void;
  /** Texto en mayúsculas (solo visual: el lector de pantalla lee el texto normal). */
  uppercase?: boolean;
  /** Etiqueta accesible si el texto visible no basta (p. ej. "Cambiar"). */
  accessibilityLabel?: string;
}

/** Etiqueta pequeña (región, nivel, estado…). Si recibe onPress, es pulsable. */
export function Chip({ label, tone = 'light', onPress, uppercase, accessibilityLabel }: Props) {
  const content = (
    <View style={[styles.chip, toneStyles[tone]]}>
      <Text style={[styles.text, textStyles[tone], uppercase && styles.uppercase]}>{label}</Text>
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [styles.touch, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    borderWidth: 2,
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
  },
  text: { fontSize: font.small, fontFamily: fonts.black },
  // Zona táctil de 48 px aunque el chip se vea más bajo (hitSlop no funciona en web).
  touch: {
    minHeight: touchMin,
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  pressed: { opacity: 0.7 },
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
