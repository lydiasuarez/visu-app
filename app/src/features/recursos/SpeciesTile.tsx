import { Pressable, StyleSheet, Text, View } from 'react-native';

import { commonNames } from '@/components/format';
import { ItemThumb } from '@/components/ItemThumb';
import type { Item } from '@/core/types';
import { colors, font, fonts, radius, solidShadow, spacing } from '@/theme';


interface Props {
  item: Item;
  onPress: () => void;
}

const THUMB_HEIGHT = 128;
const SHADOW = 4;
const BORDER = 2;

/** Ficha de la cuadrícula del atlas: foto, nombre científico (cursiva) y nombre común. */
export function SpeciesTile({ item, onPress }: Props) {
  const common = commonNames(item);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={common ? `${item.answer.name}. ${common}` : item.answer.name}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <ItemThumb item={item} style={styles.thumb} />
      <View style={styles.text}>
        <Text style={styles.name}>{item.answer.name}</Text>
        {common !== '' && (
          <Text style={styles.common} numberOfLines={2}>
            {common}
          </Text>
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: radius.xl,
    borderWidth: BORDER,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(SHADOW),
  },
  pressed: { transform: [{ translateY: SHADOW - 1 }], ...solidShadow(1) },
  // Esquinas propias en lugar de `overflow: hidden` en la tarjeta, que recortaría la sombra.
  thumb: {
    height: THUMB_HEIGHT,
    borderTopLeftRadius: radius.xl - BORDER,
    borderTopRightRadius: radius.xl - BORDER,
  },
  text: { flex: 1, padding: spacing.md, gap: spacing.xs, justifyContent: 'center' },
  name: { fontFamily: fonts.italic, fontSize: font.body, color: colors.text },
  common: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
