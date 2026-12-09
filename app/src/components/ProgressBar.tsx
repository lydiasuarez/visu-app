import { StyleSheet, View } from 'react-native';

import { colors, radius } from '@/theme';

const TRACK_HEIGHT = 10;

interface Props {
  /** Valor actual, entre 0 y `max`. */
  value: number;
  max: number;
  /** Texto que lee el lector de pantalla (p. ej. "Pregunta 3 de 20"). */
  label: string;
  color?: string;
}

/** Barra de progreso redondeada. */
export function ProgressBar({ value, max, label, color = colors.primary }: Props) {
  const ratio = max > 0 ? Math.min(Math.max(value / max, 0), 1) : 0;
  return (
    <View
      style={styles.track}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      // aria-* (y no accessibilityValue): react-native-web solo entiende estos.
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
    >
      <View style={[styles.fill, { width: `${ratio * 100}%`, backgroundColor: color }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    height: TRACK_HEIGHT,
    borderRadius: radius.pill,
    backgroundColor: colors.disabledSoft,
    overflow: 'hidden',
  },
  fill: { height: '100%', borderRadius: radius.pill },
});
