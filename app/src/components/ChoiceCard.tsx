import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, radius, spacing, touchMin } from '@/theme';

import { Icon } from './Icon';

interface Props {
  title: string;
  detail: string;
  selected: boolean;
  /** Bloqueada ("próximamente"): se ve pero no se puede elegir. */
  locked?: boolean;
  onPress: () => void;
}

/** Tarjeta elegible de un grupo (nivel, modo de corrección…) con su radio. */
export function ChoiceCard({ title, detail, selected, locked = false, onPress }: Props) {
  return (
    <Pressable
      disabled={locked}
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityLabel={`${title}. ${detail}${locked ? '. Próximamente' : ''}`}
      aria-checked={selected}
      style={({ pressed }) => [
        styles.card,
        selected && styles.selected,
        locked && styles.locked,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.text}>
        <Text style={[styles.title, locked && styles.titleLocked]}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      {locked ? (
        <View style={styles.soon}>
          <Icon name="lock" size={16} color={colors.textMuted} />
          <Text style={styles.soonText}>Próximamente</Text>
        </View>
      ) : (
        <View style={[styles.radio, selected && styles.radioOn]}>
          {selected && <View style={styles.radioDot} />}
        </View>
      )}
    </Pressable>
  );
}

const RADIO = 22;

const styles = StyleSheet.create({
  card: {
    minHeight: touchMin + spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { borderColor: colors.primaryInk, backgroundColor: colors.primarySoft },
  locked: { backgroundColor: colors.disabledSoft, borderColor: colors.disabledSoft },
  pressed: { opacity: 0.75 },
  text: { flex: 1, gap: spacing.xs },
  title: { fontSize: font.large, fontFamily: fonts.bodyBold, color: colors.text },
  // Solo en controles desactivados (WCAG los exime del contraste mínimo).
  titleLocked: { color: colors.disabled },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  soon: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  soonText: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  radio: {
    width: RADIO,
    height: RADIO,
    borderRadius: RADIO / 2,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOn: { borderColor: colors.primaryInk },
  radioDot: {
    width: RADIO / 2,
    height: RADIO / 2,
    borderRadius: RADIO / 4,
    backgroundColor: colors.primaryInk,
  },
});
