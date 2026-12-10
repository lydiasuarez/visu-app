import { Pressable, StyleSheet, Text, View } from 'react-native';

import { FeedbackPanel } from '@/components/FeedbackPanel';
import { Icon } from '@/components/Icon';
import { ItemThumb } from '@/components/ItemThumb';
import { explainMistake, findItem, getCatalog, type QuestionResult } from '@/core';
import { border, colors, font, fonts, radius, spacing, touchMin } from '@/theme';

interface Props {
  result: QuestionResult;
  open: boolean;
  onToggle: () => void;
}

const THUMB = 48;

/** Un fallo del resumen: foto, la especie correcta y lo que se eligió; se despliega la explicación. */
export function MistakeRow({ result, open, onToggle }: Props) {
  const catalog = getCatalog();
  const item = findItem(catalog, result.question.itemId);
  const chosen = result.answeredItemId ? findItem(catalog, result.answeredItemId) : undefined;
  const name = item?.answer.name ?? result.question.itemId;
  // Sin las dos especies no hay explicación que desplegar: la fila es solo informativa.
  const canExplain = Boolean(item && chosen);

  const content = (
    <>
      {item && <ItemThumb item={item} style={styles.thumb} />}
      <View style={styles.text}>
        <Text style={styles.name}>{name}</Text>
        <Text style={styles.detail} numberOfLines={2}>
          {chosen ? (
            <>
              Respondiste <Text style={styles.italic}>{chosen.answer.name}</Text>
            </>
          ) : (
            'Sin respuesta'
          )}
        </Text>
      </View>
    </>
  );

  if (!canExplain || !item || !chosen) return <View style={styles.row}>{content}</View>;

  return (
    <View style={styles.wrap}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        aria-expanded={open}
        accessibilityLabel={`${name}. Respondiste ${chosen.answer.name}. ${open ? 'Ocultar' : 'Ver'} explicación`}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        {content}
        <Icon name={open ? 'up' : 'down'} color={colors.textMuted} />
      </Pressable>
      {/* La misma explicación que "Ver por qué" durante el test. */}
      {open && (
        <FeedbackPanel
          correctItem={item}
          correctImageId={result.question.imageId}
          explanation={explainMistake(catalog, item.id, chosen.id)}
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
    borderWidth: border.regular,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.wrongSoft },
  // El rojo va en la foto y en "Respondiste": la lista no pesa tanto.
  thumb: {
    width: THUMB,
    height: THUMB,
    borderRadius: radius.md,
    borderWidth: border.regular,
    borderColor: colors.wrongBorder,
  },
  text: { flex: 1, gap: spacing.xxs },
  name: { fontFamily: fonts.italic, fontSize: font.body, color: colors.text },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.wrong },
  italic: { fontFamily: fonts.italic },
});
