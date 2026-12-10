import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import type { BlockSummary } from '@/core/atlas';
import { colors, font, fonts, radius, solidShadow, spacing } from '@/theme';

import { BLOCK_ICONS } from './blocks';
import { fichas } from '@/components/format';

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
      <View style={[styles.tile, soon && styles.tileSoon]}>
        <Icon name={icon} color={soon ? colors.textMuted : colors.primaryInk} />
      </View>
      <Text style={[styles.name, soon && styles.nameSoon]}>{block.name}</Text>
      {soon ? (
        <View style={styles.soon}>
          <Icon name="lock" size={14} color={colors.textMuted} />
          <Text style={styles.detail}>Próximamente</Text>
        </View>
      ) : (
        <Text style={styles.detail}>{fichas(block.count)}</Text>
      )}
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
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(SHADOW),
  },
  cardSoon: { backgroundColor: colors.disabledSoft, borderColor: colors.disabledSoft },
  pressed: { transform: [{ translateY: SHADOW - 2 }], ...solidShadow(2) },
  tile: {
    width: TILE,
    height: TILE,
    marginBottom: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    transform: [{ rotate: '-3deg' }],
  },
  tileSoon: { backgroundColor: colors.surface },
  name: { fontFamily: fonts.title, fontSize: font.large, color: colors.text },
  nameSoon: { color: colors.textMuted },
  detail: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.textMuted },
  soon: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
