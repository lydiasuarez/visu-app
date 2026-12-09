import { StyleSheet, Text, View } from 'react-native';

import type { explainMistake } from '@/core';
import type { Item } from '@/core/types';
import { colors, font, fonts, radius, solidShadow, spacing } from '@/theme';

import { commonNames, sharedRankText, taxonomySummary } from './format';

type Explanation = ReturnType<typeof explainMistake>;

interface Props {
  correctItem: Item;
  explanation: Explanation;
}

/** Explicación de un fallo: cuál era, qué se eligió y en qué se diferencian. */
export function FeedbackPanel({ correctItem, explanation }: Props) {
  const names = commonNames(correctItem);
  const taxonomy = taxonomySummary(correctItem);

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow} accessibilityRole="header">
        Respuesta correcta
      </Text>
      <Text style={styles.name}>{correctItem.answer.name}</Text>
      {names !== '' && <Text style={styles.common}>{names}</Text>}
      {taxonomy !== '' && <Text style={styles.taxonomy}>{taxonomy}</Text>}

      <View style={styles.divider} />

      <Text style={styles.body}>
        Elegiste <Text style={styles.italic}>{explanation.chosen.answer.name}</Text>
        {explanation.chosen.common_names_es.length > 0
          ? ` (${commonNames(explanation.chosen)})`
          : ''}
        .
      </Text>
      <Text style={styles.rank}>{sharedRankText(explanation.sharedRank)}.</Text>
      {explanation.differences.map((difference, i) => (
        <Text key={i} style={styles.bullet}>
          • {difference}
        </Text>
      ))}
      {explanation.confusion?.differences ? (
        <Text style={styles.body}>{explanation.confusion.differences}</Text>
      ) : null}
      {explanation.confusion?.tips.map((tip, i) => (
        <Text key={`tip-${i}`} style={styles.bullet}>
          💡 {tip}
        </Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(5),
  },
  eyebrow: {
    fontFamily: fonts.black,
    fontSize: font.small,
    color: colors.textMuted,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  name: { fontFamily: fonts.italic, fontSize: font.title, color: colors.correct },
  italic: { fontFamily: fonts.italic },
  common: { fontFamily: fonts.body, fontSize: font.body, color: colors.text },
  taxonomy: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.sm },
  body: { fontFamily: fonts.body, fontSize: font.body, color: colors.text, lineHeight: 22 },
  rank: { fontFamily: fonts.bodyBold, fontSize: font.body, color: colors.text },
  bullet: {
    fontFamily: fonts.body,
    fontSize: font.body,
    color: colors.text,
    lineHeight: 22,
    paddingLeft: spacing.xs,
  },
});
