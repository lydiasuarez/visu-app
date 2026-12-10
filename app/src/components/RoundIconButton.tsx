import { Pressable, StyleSheet } from 'react-native';

import { colors, solidShadow, touchMin } from '@/theme';

import { Icon, type IconName } from './Icon';

interface Props {
  icon: IconName;
  /** Etiqueta accesible (el icono no tiene texto). */
  label: string;
  onPress: () => void;
}

const SHADOW = 3;
const SHADOW_PRESSED = 1;

/** Botón redondo de 48 px con un icono (atrás, cerrar…). */
export function RoundIconButton({ icon, label, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      <Icon name={icon} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: touchMin,
    height: touchMin,
    borderRadius: touchMin / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    ...solidShadow(SHADOW),
  },
  pressed: { transform: [{ translateY: SHADOW - SHADOW_PRESSED }], ...solidShadow(SHADOW_PRESSED) },
});
