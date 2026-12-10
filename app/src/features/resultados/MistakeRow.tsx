import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FeedbackPanel } from '@/components/FeedbackPanel';
import { Icon } from '@/components/Icon';
import { ItemThumb } from '@/components/ItemThumb';
import { explainMistake, getCatalog, getItem, type QuestionResult } from '@/core';
import { colors, font, fonts, radius, spacing, touchMin } from '@/theme';

interface Props {
  result: QuestionResult;
  open: boolean;
  onToggle: () => void;
}

const THUMB = 48;

/** Un fallo del resumen: foto, la especie correcta y lo que se eligió; se despliega la explicación. */
export function MistakeRow({ result, open, onToggle }: Props) {
  const catalog = getCatalog();
  const item = getItem(catalog, result.question.itemId);
  const chosenId = result.answeredItemId;
  const chosen = chosenId ? getItem(catalog, chosenId).answer.name : '—';

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        aria-expanded={open}
        accessibilityLabel={`${item.answer.name}. Respondiste ${chosen}. ${open ? 'Ocultar' : 'Ver'} explicación`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <ItemThumb item={item} style={styles.thumb} />
        <View style={styles.text}>
          <Text style={styles.name}>{item.answer.name}</Text>
          <Text style={styles.detail} numberOfLines={1}>
            Respondiste <Text style={styles.italic}>{chosen}</Text>
          </Text>
        </View>
        <Icon name={open ? 'up' : 'down'} color={colors.textMuted} />
      </Pressable>
      {/* La misma explicación que "Ver por qué" durante el test. */}
      {open && chosenId && (
        <FeedbackPanel
          correctItem={item}
          correctImageId={result.question.imageId}
          explanation={explainMistake(catalog, item.id, chosenId)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm },
  row: {
    minHeight: touchMin + spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.wrongBorder,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.wrongSoft },
  thumb: { width: THUMB, height: THUMB, borderRadius: radius.md },
  text: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.italic, fontSize: font.body, color: colors.text },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.wrong },
  italic: { fontFamily: fonts.italic },
});
