import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

import { Icon, type IconName } from './Icon';

type Tone = 'primary' | 'accent' | 'warm';

interface Props {
  title: string;
  detail?: string;
  /** Icono en una baldosa de color a la izquierda. */
  icon?: IconName;
  tone?: Tone;
  /** Número a la izquierda en lugar de icono (p. ej. "01"). */
  number?: string;
  onPress: () => void;
}

const TILE = 44;
const SHADOW = 4;

/** Fila pulsable que lleva a otra pantalla: icono o número, título, detalle y flecha. */
export function NavRow({ title, detail, icon, tone = 'primary', number, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${title}. ${detail}` : title}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {icon && (
        <View style={[styles.tile, tileStyles[tone]]}>
          <Icon name={icon} color={inkColors[tone]} />
        </View>
      )}
      {number && <Text style={styles.number}>{number}</Text>}
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        {detail && <Text style={styles.detail}>{detail}</Text>}
      </View>
      <Icon name="arrow" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: touchMin + spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(SHADOW),
  },
  pressed: { transform: [{ translateY: SHADOW - 1 }], ...solidShadow(1) },
  tile: {
    width: TILE,
    height: TILE,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: {
    width: TILE,
    textAlign: 'center',
    fontFamily: fonts.titleBold,
    fontSize: font.body,
    color: colors.textMuted,
  },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.title, fontSize: font.large, color: colors.text },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});

const tileStyles = StyleSheet.create({
  primary: { backgroundColor: colors.primarySoft },
  accent: { backgroundColor: colors.accentSoft },
  warm: { backgroundColor: colors.warmSoft },
});

const inkColors: Record<Tone, string> = {
  primary: colors.primaryInk,
  accent: colors.accentInk,
  warm: colors.warmInk,
};
