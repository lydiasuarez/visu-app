import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

interface Props {
  title: string;
  detail: string;
  onPress: () => void;
}

const SHADOW = 5;
const SHADOW_PRESSED = 2;

/** Tarjeta verde destacada que lleva a la pantalla de Premium. */
export function PremiumCard({ title, detail, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${detail}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <Icon name="crown" color={colors.primaryText} />
      <View style={styles.text}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.detail}>{detail}</Text>
      </View>
      <Icon name="arrow" color={colors.primaryText} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: touchMin + spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    backgroundColor: colors.primary,
    ...solidShadow(SHADOW, colors.primaryShadow),
  },
  pressed: {
    transform: [{ translateY: SHADOW - SHADOW_PRESSED }],
    ...solidShadow(SHADOW_PRESSED, colors.primaryShadow),
  },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.title, fontSize: font.large, color: colors.primaryText },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.primaryText },
});
