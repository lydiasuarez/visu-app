import { Pressable, StyleSheet, Text } from 'react-native';

import { buttonHeight, colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

import { Icon, type IconName } from './Icon';

interface Props {
  label: string;
  onPress: () => void;
  /**
   * primary: verde con sombra sólida; secondary: borde verde; text: solo texto
   * verde; link: texto pequeño y discreto (acciones secundarias).
   */
  variant?: Variant;
  /** Icono opcional a la izquierda del texto. */
  icon?: IconName;
  disabled?: boolean;
  /** Nombre para el lector de pantalla si el texto visible no basta (p. ej. varios "Todo"). */
  accessibilityLabel?: string;
}

type Variant = 'primary' | 'secondary' | 'text' | 'link';

const SHADOW = 5;
const SHADOW_PRESSED = 2;

/** Botón grande de acción, con efecto de botón físico al pulsar. */
export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  accessibilityLabel,
}: Props) {
  const flat = variant === 'text' || variant === 'link';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [
        styles.base,
        styles[variant],
        disabled && !flat && styles.disabled,
        pressed && !disabled && (variant === 'primary' ? styles.pressedPrimary : styles.pressed),
      ]}
    >
      {icon && <Icon name={icon} size={variant === 'link' ? 16 : 20} color={labelColor[variant]} />}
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
    flexDirection: 'row',
    gap: spacing.sm,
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
  link: { minHeight: touchMin, alignSelf: 'center', backgroundColor: 'transparent' },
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

const labelColor: Record<Variant, string> = {
  primary: colors.primaryText,
  secondary: colors.primaryInk,
  text: colors.primaryInk,
  link: colors.textMuted,
};

const labelStyles = StyleSheet.create({
  primary: { color: labelColor.primary },
  secondary: { color: labelColor.secondary },
  text: { color: labelColor.text },
  link: { color: labelColor.link, fontSize: font.small, fontFamily: fonts.body },
});
