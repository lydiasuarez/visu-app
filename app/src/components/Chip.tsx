import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, font, radius, spacing } from '@/theme';

interface Props {
  label: string;
  /** "dark" para ir encima de la foto. */
  tone?: 'light' | 'dark';
  onPress?: () => void;
}

/** Etiqueta pequeña (región, estado…). Si recibe onPress, es pulsable. */
export function Chip({ label, tone = 'light', onPress }: Props) {
  const content = (
    <View style={[styles.chip, tone === 'dark' ? styles.dark : styles.light]}>
      <Text style={[styles.text, tone === 'dark' ? styles.darkText : styles.lightText]}>
        {label}
      </Text>
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" hitSlop={10}>
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    alignSelf: 'flex-start',
    borderRadius: radius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
  },
  light: { backgroundColor: colors.primarySoft },
  dark: { backgroundColor: 'rgba(0, 0, 0, 0.6)' },
  text: { fontSize: font.small, fontWeight: '700' },
  lightText: { color: colors.primary },
  darkText: { color: '#FFFFFF' },
});
