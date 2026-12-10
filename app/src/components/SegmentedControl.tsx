import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { border, colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

interface Props<T extends string> {
  /** Nombre accesible del grupo. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

const TRACK_PADDING = spacing.xs;
const SLIDE_MS = 180;

/**
 * Interruptor de dos o más posiciones, como "Sonido / Silencio" del iPhone:
 * una sola pista y siempre una opción activa. Solo se desliza la pastilla de
 * fondo; los textos no se mueven (solo cambian de color).
 */
export function SegmentedControl<T extends string>({ label, options, value, onChange }: Props<T>) {
  const index = Math.max(
    options.findIndex((o) => o.value === value),
    0,
  );
  const [trackWidth, setTrackWidth] = useState(0);
  const segment = trackWidth > 0 ? (trackWidth - TRACK_PADDING * 2) / options.length : 0;
  const [x] = useState(() => new Animated.Value(index));

  useEffect(() => {
    Animated.timing(x, {
      toValue: index,
      duration: SLIDE_MS,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [index, x]);

  return (
    <View
      style={styles.track}
      onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {segment > 0 && (
        <Animated.View
          style={[
            styles.thumb,
            { width: segment, transform: [{ translateX: Animated.multiply(x, segment) }] },
          ]}
        />
      )}
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            aria-checked={on}
            style={styles.segment}
          >
            <Text style={[styles.text, on && styles.textOn]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    padding: TRACK_PADDING,
    borderRadius: radius.pill,
    backgroundColor: colors.disabledSoft,
  },
  // La elegida no se distingue solo por el color: la pastilla lleva borde verde.
  thumb: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: radius.pill,
    borderWidth: border.regular,
    borderColor: colors.primaryInk,
    backgroundColor: colors.primarySoft,
    ...solidShadow(2, colors.primaryBorder),
  },
  segment: {
    flex: 1,
    minHeight: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { fontSize: font.body, fontFamily: fonts.bodyBold, color: colors.textMuted },
  textOn: { color: colors.primaryInk },
});
