import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { OptionState } from '@/core';
import { colors, font, fonts, radius, solidShadow, spacing } from '@/theme';

import { Icon } from './Icon';

interface Props {
  /** Letra de la opción (A, B, C…). */
  letter: string;
  /** Nombre científico (se muestra en cursiva). */
  label: string;
  state: OptionState;
  /** Si es la opción elegida (también tras corregir). */
  chosen: boolean;
  locked: boolean;
  onPress: () => void;
}

const SHADOW = 4;
const SHADOW_PRESSED = 1;
const BADGE_SIZE = 32;
/** Alto fijo (caben dos líneas): todas las opciones miden igual en cada pregunta. */
const OPTION_HEIGHT = 60;

/** Lo que oye un lector de pantalla además del nombre. */
const SPOKEN: Partial<Record<OptionState, string>> = {
  correct: 'respuesta correcta',
  wrong: 'tu respuesta, incorrecta',
};

/** Opción de respuesta: letra, nombre científico en cursiva y marca de estado. */
export function OptionButton({ letter, label, state, chosen, locked, onPress }: Props) {
  const spoken = SPOKEN[state];
  return (
    <Pressable
      onPress={onPress}
      disabled={locked}
      // Opción de un grupo de respuestas: solo una puede estar elegida.
      accessibilityRole="radio"
      accessibilityLabel={spoken ? `${label}, ${spoken}` : label}
      aria-checked={chosen}
      style={({ pressed }) => [styles.base, boxStyles[state], pressed && !locked && styles.pressed]}
    >
      <View style={[styles.badge, badgeStyles[state]]}>
        {state === 'correct' ? (
          <Icon name="check" size={18} color={colors.primaryText} />
        ) : state === 'wrong' ? (
          <Icon name="close" size={16} color={colors.primaryText} />
        ) : (
          <Text style={[styles.letter, state === 'selected' && styles.letterOn]}>{letter}</Text>
        )}
      </View>
      <Text style={[styles.label, labelStyles[state]]} numberOfLines={2}>
        {label}
      </Text>
      {/* Hueco fijo para la marca: el nombre no se mueve al elegir. */}
      <View style={styles.mark}>
        {state === 'selected' && <Icon name="check" size={20} color={colors.primaryInk} />}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    height: OPTION_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.xl,
    borderWidth: 2,
    backgroundColor: colors.surface,
  },
  pressed: { transform: [{ translateY: SHADOW - SHADOW_PRESSED }], ...solidShadow(SHADOW_PRESSED) },
  badge: {
    width: BADGE_SIZE,
    height: BADGE_SIZE,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: { width: 20 },
  letter: { fontFamily: fonts.black, fontSize: font.small, color: colors.textMuted },
  letterOn: { color: colors.primaryText },
  label: { flex: 1, fontSize: font.large, fontFamily: fonts.italic, color: colors.text },
});

// Elegida: fondo blanco, solo el borde y la letra en verde. El relleno de
// color llega al corregir.
const boxStyles = StyleSheet.create({
  idle: { borderColor: colors.border, ...solidShadow(SHADOW) },
  selected: { borderColor: colors.primaryInk, ...solidShadow(SHADOW, colors.primaryBorder) },
  correct: {
    borderColor: colors.correctBorder,
    backgroundColor: colors.correctSoft,
    ...solidShadow(SHADOW, colors.correctBorder),
  },
  wrong: {
    borderColor: colors.wrongBorder,
    backgroundColor: colors.wrongSoft,
    ...solidShadow(SHADOW, colors.wrongBorder),
  },
  // Sin opacidad: los nombres descartados también se estudian y deben leerse bien.
  dimmed: { borderColor: colors.border },
});

const badgeStyles = StyleSheet.create({
  idle: { backgroundColor: colors.disabledSoft },
  selected: { backgroundColor: colors.primaryInk },
  correct: { backgroundColor: colors.correct },
  wrong: { backgroundColor: colors.wrong },
  dimmed: { backgroundColor: colors.disabledSoft },
});

const labelStyles: Partial<Record<OptionState, { color: string }>> = {
  correct: { color: colors.correct },
  wrong: { color: colors.wrong },
  dimmed: { color: colors.textMuted },
};
