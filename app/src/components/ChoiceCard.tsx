import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, overline, radius, spacing, touchMin } from '@/theme';

import { Icon } from './Icon';

interface Props {
  title: string;
  /** Texto pequeño en mayúsculas sobre el título (p. ej. "Comunidad autónoma"). */
  eyebrow?: string;
  /** Número en una baldosa a la izquierda (p. ej. el nivel de dificultad). */
  number?: number;
  /** Texto de ayuda bajo el título. Sin él, la tarjeta es una fila más baja. */
  detail?: string;
  selected: boolean;
  /** radio: una sola de su grupo; checkbox: se pueden marcar varias. */
  kind?: 'radio' | 'checkbox';
  /** Bloqueada ("próximamente"): se ve pero no se puede elegir. */
  locked?: boolean;
  onPress: () => void;
}

/** Tarjeta elegible de un grupo (nivel, modo de corrección, comunidades…). */
export function ChoiceCard({
  title,
  eyebrow,
  number,
  detail,
  selected,
  kind = 'radio',
  locked = false,
  onPress,
}: Props) {
  const radio = kind === 'radio';
  return (
    <Pressable
      disabled={locked}
      onPress={onPress}
      accessibilityRole={kind}
      accessibilityLabel={[title, detail, locked && 'Próximamente'].filter(Boolean).join('. ')}
      aria-checked={selected}
      style={({ pressed }) => [
        styles.card,
        !detail && styles.compact,
        selected && styles.selected,
        locked && styles.locked,
        pressed && styles.pressed,
      ]}
    >
      {number !== undefined && (
        <View style={[styles.number, selected && styles.numberOn]}>
          <Text style={[styles.numberText, selected && styles.numberTextOn]}>{number}</Text>
        </View>
      )}
      <View style={styles.text}>
        {eyebrow && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        <Text
          style={[
            styles.title,
            !detail && !eyebrow && styles.titleCompact,
            locked && styles.titleLocked,
          ]}
        >
          {title}
        </Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
      {locked ? (
        <View style={styles.soon}>
          <Icon name="lock" size={16} color={colors.textMuted} />
          <Text style={styles.soonText}>Próximamente</Text>
        </View>
      ) : (
        <View
          style={[
            styles.mark,
            radio ? styles.radio : styles.box,
            selected && (radio ? styles.radioOn : styles.boxOn),
          ]}
        >
          {selected &&
            (radio ? (
              <View style={styles.radioDot} />
            ) : (
              <Icon name="check" size={16} color={colors.primaryText} />
            ))}
        </View>
      )}
    </Pressable>
  );
}

const MARK = 24;
const NUMBER = 38;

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
  compact: { minHeight: touchMin, paddingVertical: spacing.sm },
  selected: { borderColor: colors.primaryInk, backgroundColor: colors.primarySoft },
  locked: { backgroundColor: colors.disabledSoft, borderColor: colors.disabledSoft },
  pressed: { opacity: 0.75 },
  text: { flex: 1, gap: spacing.xs },
  number: {
    width: NUMBER,
    height: NUMBER,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.disabledSoft,
  },
  numberOn: { backgroundColor: colors.primaryInk },
  numberText: { fontFamily: fonts.titleBold, fontSize: font.body, color: colors.textMuted },
  numberTextOn: { color: colors.primaryText },
  title: { fontSize: font.large, fontFamily: fonts.bodyBold, color: colors.text },
  eyebrow: overline,
  titleCompact: { fontSize: font.body, fontFamily: fonts.body },
  // Solo en controles desactivados (WCAG los exime del contraste mínimo).
  titleLocked: { color: colors.disabled },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  soon: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  soonText: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  // Borde sin marcar con contraste ≥ 3:1 (WCAG 1.4.11): es lo único que indica el control.
  mark: {
    width: MARK,
    height: MARK,
    borderWidth: 2,
    borderColor: colors.textMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radio: { borderRadius: MARK / 2 },
  radioOn: { borderColor: colors.primaryInk },
  radioDot: {
    width: MARK / 2,
    height: MARK / 2,
    borderRadius: MARK / 4,
    backgroundColor: colors.primaryInk,
  },
  box: { borderRadius: radius.sm },
  boxOn: { borderColor: colors.primaryInk, backgroundColor: colors.primaryInk },
});
