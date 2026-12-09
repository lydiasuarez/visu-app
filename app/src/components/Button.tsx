import { Pressable, StyleSheet, Text } from 'react-native';

import { buttonHeight, colors, font, fonts, radius, solidShadow, spacing } from '@/theme';

interface Props {
  label: string;
  onPress: () => void;
  /** primary: verde con sombra sólida; secondary: borde verde; text: solo texto. */
  variant?: 'primary' | 'secondary' | 'text';
  disabled?: boolean;
}

const SHADOW = 5;
const SHADOW_PRESSED = 2;

/** Botón grande de acción, con efecto de botón físico al pulsar. */
export function Button({ label, onPress, variant = 'primary', disabled = false }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        disabled && (variant === 'text' ? undefined : styles.disabled),
        pressed && !disabled && (variant === 'primary' ? styles.pressedPrimary : styles.pressed),
      ]}
    >
      <Text style={[styles.label, labelStyles[variant], disabled && styles.labelDisabled]}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: buttonHeight,
    borderRadius: radius.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primary: {
    backgroundColor: colors.primary,
    ...solidShadow(SHADOW, colors.primaryShadow),
  },
  secondary: {
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
  },
  text: { backgroundColor: 'transparent' },
  // Desactivado: gris sólido (sin opacidad) para que el texto siga siendo legible.
  disabled: {
    backgroundColor: colors.disabledSoft,
    borderColor: colors.border,
    boxShadow: 'none',
  },
  pressed: { backgroundColor: colors.primarySoft },
  pressedPrimary: {
    transform: [{ translateY: SHADOW - SHADOW_PRESSED }],
    ...solidShadow(SHADOW_PRESSED, colors.primaryShadow),
  },
  label: { fontSize: font.large, fontFamily: fonts.black },
  labelDisabled: { color: colors.textMuted },
});

const labelStyles = StyleSheet.create({
  primary: { color: colors.primaryText },
  secondary: { color: colors.primaryInk },
  text: { color: colors.primaryInk },
});
