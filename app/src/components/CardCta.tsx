import { StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, radius, spacing } from '@/theme';

import { Icon } from './Icon';

/**
 * Píldora blanca «Texto ›» dentro de una tarjeta pulsable. Es solo visual:
 * la tarjeta entera es el botón, así que no se pulsa por separado.
 */
export function CardCta({ label }: { label: string }) {
  return (
    <View style={styles.cta}>
      <Text style={styles.text}>{label}</Text>
      <Icon name="arrow" size={16} color={colors.primaryInk} />
    </View>
  );
}

const styles = StyleSheet.create({
  cta: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  text: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.primaryInk },
});
