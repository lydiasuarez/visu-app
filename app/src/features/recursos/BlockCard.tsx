import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fichas } from '@/components/format';
import { IconTile } from '@/components/IconTile';
import { SoonTag } from '@/components/SoonTag';
import type { BlockSummary } from '@/core/atlas';
import { border, colors, font, fonts, pressedShadow, radius, solidShadow, spacing, tiltSoft } from '@/theme';

import { BLOCK_ICONS } from './blocks';

interface Props {
  block: BlockSummary;
  onPress: () => void;
}

const TILE = 44;
const MIN_HEIGHT = 132;
const SHADOW = 5;

/**
 * Tarjeta de un bloque del temario. Sin fichas todavía, se ve como
 * "Próximamente" y no se puede pulsar.
 */
export function BlockCard({ block, onPress }: Props) {
  const soon = block.count === 0;
  const icon = BLOCK_ICONS[block.id];
  const content = (
    <>
      <View style={styles.tile}>
        <IconTile icon={icon} tone={soon ? 'surface' : 'primary'} size={TILE} />
      </View>
      <Text style={[styles.name, soon && styles.nameSoon]}>{block.name}</Text>
      {soon ? <SoonTag /> : <Text style={styles.detail}>{fichas(block.count)}</Text>}
    </>
  );

  if (soon) {
    return (
      <View
        style={[styles.card, styles.cardSoon]}
        accessible
        accessibilityLabel={`${block.name}. Próximamente`}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${block.name}. ${fichas(block.count)}`}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: MIN_HEIGHT,
    padding: spacing.lg,
    gap: spacing.xs,
    borderRadius: radius.xl,
    borderWidth: border.regular,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(SHADOW),
  },
  cardSoon: { backgroundColor: colors.disabledSoft, borderColor: colors.disabledSoft },
  pressed: pressedShadow(SHADOW, 2),
  tile: { marginBottom: spacing.sm, transform: [{ rotate: tiltSoft }] },
  name: { fontFamily: fonts.title, fontSize: font.large, color: colors.text },
  nameSoon: { color: colors.textMuted },
  detail: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.textMuted },
});
