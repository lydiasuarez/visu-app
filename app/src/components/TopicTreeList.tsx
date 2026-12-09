import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { topicTree } from '@/core';
import { colors, font, fonts, radius, spacing, touchMin } from '@/theme';

export type TopicNode = ReturnType<typeof topicTree>[number];

interface Props {
  nodes: TopicNode[];
  onSelect: (node: TopicNode) => void;
}

/** Árbol de temas aplanado con sangría por nivel. Cualquier nodo es seleccionable. */
export function TopicTreeList({ nodes, onSelect }: Props) {
  const rows: { node: TopicNode; depth: number }[] = [];
  const walk = (list: TopicNode[], depth: number) => {
    [...list]
      .sort((a, b) => a.topic.order - b.topic.order)
      .forEach((node) => {
        rows.push({ node, depth });
        walk(node.children, depth + 1);
      });
  };
  walk(nodes, 0);

  return (
    <View style={styles.list}>
      {rows.map(({ node, depth }) => {
        const empty = node.examCount === 0;
        const isRoot = depth === 0;
        const label = isRoot ? `Todo ${node.topic.name}` : node.topic.name;
        return (
          <Pressable
            key={node.topic.id}
            disabled={empty}
            onPress={() => onSelect(node)}
            accessibilityRole="button"
            accessibilityState={{ disabled: empty }}
            style={({ pressed }) => [
              styles.row,
              { marginLeft: depth * spacing.lg },
              isRoot && styles.rowRoot,
              pressed && styles.pressed,
            ]}
          >
            <Text
              style={[
                styles.name,
                isRoot && styles.nameRoot,
                depth === 1 && styles.nameBlock,
                empty && styles.nameEmpty,
              ]}
            >
              {label}
            </Text>
            <Text style={[styles.count, isRoot && styles.countRoot]}>
              {node.examCount} {node.examCount === 1 ? 'especie' : 'especies'}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  row: {
    minHeight: touchMin + 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  rowRoot: { backgroundColor: colors.primary, borderColor: colors.primary },
  pressed: { opacity: 0.7 },
  name: { flex: 1, fontFamily: fonts.body, fontSize: font.body, color: colors.text },
  nameRoot: { color: colors.primaryText, fontFamily: fonts.bodyBold, fontSize: font.large },
  nameBlock: { fontFamily: fonts.bodyBold },
  nameEmpty: { color: colors.disabled },
  count: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  countRoot: { color: colors.primaryText },
});
