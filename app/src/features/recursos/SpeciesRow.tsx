import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { ItemThumb } from '@/components/ItemThumb';
import type { Item } from '@/core/types';
import { border, colors, font, fonts, pressedShadow, radius, solidShadow, spacing, touchMin } from '@/theme';

interface Props {
  item: Item;
  /** Texto bajo el nombre (nombre común, en qué se parecen…). */
  detail?: string;
  onPress: () => void;
}

const THUMB = 72;
const SHADOW = 3;
const BORDER = border.regular;

/** Fila con miniatura y nombre científico que abre la ficha (resultados, parecidas). */
export function SpeciesRow({ item, detail, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={detail ? `${item.answer.name}. ${detail}` : item.answer.name}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <ItemThumb item={item} style={styles.thumb} />
      <View style={styles.text}>
        <Text style={styles.name}>{item.answer.name}</Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      <Icon name="arrow" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: Math.max(THUMB, touchMin),
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingRight: spacing.md,
    borderRadius: radius.lg,
    borderWidth: BORDER,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(SHADOW),
  },
  pressed: pressedShadow(SHADOW),
  // Esquinas propias en lugar de `overflow: hidden` en la fila, que recortaría la sombra.
  thumb: {
    width: THUMB,
    alignSelf: 'stretch',
    minHeight: THUMB,
    borderTopLeftRadius: radius.lg - BORDER,
    borderBottomLeftRadius: radius.lg - BORDER,
  },
  text: { flex: 1, gap: spacing.xxs, paddingVertical: spacing.sm },
  name: { fontFamily: fonts.italic, fontSize: font.body, color: colors.text },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
