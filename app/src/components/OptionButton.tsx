import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, font, radius, spacing, touchMin } from '@/theme';

export type OptionState = 'idle' | 'correct' | 'wrong' | 'dimmed';

interface Props {
  label: string;
  state: OptionState;
  locked: boolean;
  onPress: () => void;
}

/** Opción de respuesta: nombre científico en cursiva. */
export function OptionButton({ label, state, locked, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={locked}
      accessibilityRole="button"
      accessibilityState={{ disabled: locked, selected: state === 'correct' || state === 'wrong' }}
      style={({ pressed }) => [
        styles.base,
        state === 'correct' && styles.correct,
        state === 'wrong' && styles.wrong,
        state === 'dimmed' && styles.dimmed,
        pressed && !locked && styles.pressed,
      ]}
    >
      <Text
        style={[
          styles.label,
          state === 'correct' && styles.labelCorrect,
          state === 'wrong' && styles.labelWrong,
        ]}
      >
        {state === 'correct' ? '✓ ' : state === 'wrong' ? '✗ ' : ''}
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: touchMin + 8,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  correct: { borderColor: colors.correct, backgroundColor: colors.correctSoft },
  wrong: { borderColor: colors.wrong, backgroundColor: colors.wrongSoft },
  dimmed: { opacity: 0.55 },
  pressed: { backgroundColor: colors.primarySoft },
  label: { fontSize: font.large, fontStyle: 'italic', color: colors.text },
  labelCorrect: { color: colors.correct, fontWeight: '700' },
  labelWrong: { color: colors.wrong, fontWeight: '700' },
});
