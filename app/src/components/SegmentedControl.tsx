import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

interface Props<T extends string> {
  /** Nombre accesible del grupo. */
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

const TRACK_PADDING = spacing.xs;

/**
 * Interruptor de dos o más posiciones, como "Sonido / Silencio" del iPhone:
 * una sola pista y siempre hay exactamente una opción activa.
 */
export function SegmentedControl<T extends string>({ label, options, value, onChange }: Props<T>) {
  return (
    <View style={styles.track} accessibilityRole="radiogroup" accessibilityLabel={label}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={o.value}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            aria-checked={on}
            style={[styles.segment, on && styles.segmentOn]}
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
  segment: {
    flex: 1,
    minHeight: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill,
  },
  segmentOn: { backgroundColor: colors.surface, ...solidShadow(2) },
  text: { fontSize: font.body, fontFamily: fonts.bodyBold, color: colors.textMuted },
  textOn: { color: colors.primaryInk },
});
