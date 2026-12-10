import { StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { colors, font, fonts, overline, radius, spacing } from '@/theme';

type Tone = 'accent' | 'correct' | 'neutral';

interface Props {
  icon: IconName;
  tone: Tone;
  eyebrow: string;
  title: string;
  text: string;
}

const TILE = 64;

/** Cabecera centrada del resumen: icono en recuadro girado, antetítulo, título y detalle. */
export function ResultHero({ icon, tone, eyebrow, title, text }: Props) {
  return (
    <View style={styles.hero}>
      <View style={[styles.tile, tiles[tone]]} aria-hidden accessibilityElementsHidden>
        <Icon name={icon} size={28} color={ink[tone]} />
      </View>
      <Text style={[styles.eyebrow, { color: ink[tone] }]}>{eyebrow}</Text>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      <Text style={styles.text}>{text}</Text>
    </View>
  );
}

const ink: Record<Tone, string> = {
  accent: colors.accentInk,
  correct: colors.correct,
  neutral: colors.textMuted,
};

const tiles = StyleSheet.create({
  accent: { backgroundColor: colors.accentSoft },
  correct: { backgroundColor: colors.correctSoft },
  neutral: { backgroundColor: colors.disabledSoft },
});

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  tile: {
    width: TILE,
    height: TILE,
    marginBottom: spacing.sm,
    borderRadius: radius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    transform: [{ rotate: '-4deg' }],
  },
  eyebrow: { ...overline, fontFamily: fonts.black },
  title: {
    fontFamily: fonts.titleBold,
    fontSize: font.heading,
    color: colors.text,
    textAlign: 'center',
  },
  text: {
    fontFamily: fonts.body,
    fontSize: font.small,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
