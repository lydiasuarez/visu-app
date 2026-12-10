import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { colors, font, fonts } from '@/theme';

const SIZE = 96;
const STROKE = 9;
const R = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * R;

interface Props {
  /** Porcentaje de 0 a 100. */
  pct: number;
  label: string;
}

/** Anillo de porcentaje con el número en el centro (decorativo: el dato se lee aparte). */
export function ScoreRing({ pct, label }: Props) {
  const filled = (Math.min(100, Math.max(0, pct)) / 100) * CIRCUMFERENCE;
  return (
    <View style={styles.ring} aria-hidden accessibilityElementsHidden>
      <Svg width={SIZE} height={SIZE} style={StyleSheet.absoluteFill}>
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          stroke={colors.border}
          strokeWidth={STROKE}
          fill="none"
        />
        <Circle
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={R}
          stroke={colors.primary}
          strokeWidth={STROKE}
          strokeLinecap="round"
          strokeDasharray={`${filled} ${CIRCUMFERENCE}`}
          // Empieza arriba, como un reloj.
          transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
          fill="none"
        />
      </Svg>
      <Text style={styles.value}>{pct}%</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  ring: { width: SIZE, height: SIZE, alignItems: 'center', justifyContent: 'center' },
  value: { fontFamily: fonts.titleBold, fontSize: font.title, color: colors.text },
  label: {
    fontFamily: fonts.bodyBold,
    fontSize: font.tiny,
    color: colors.textMuted,
    textTransform: 'uppercase',
  },
});
