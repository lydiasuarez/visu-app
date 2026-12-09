import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { explainMistake } from '@/core';
import type { Item } from '@/core/types';
import { colors, font, fonts, radius, spacing, touchMin } from '@/theme';

import { commonNames, sharedRankText, taxonomySummary } from './format';

type Explanation = ReturnType<typeof explainMistake>;

interface Props {
  correctItem: Item;
  /** Solo si se ha fallado. */
  explanation?: Explanation;
  onReport: () => void;
}

/** Panel que aparece tras responder: acierto o explicación del fallo. */
export function FeedbackPanel({ correctItem, explanation, onReport }: Props) {
  const ok = !explanation;
  const names = commonNames(correctItem);
  const taxonomy = taxonomySummary(correctItem);

  return (
    <View style={[styles.panel, ok ? styles.panelOk : styles.panelWrong]}>
      {ok ? (
        <Text style={[styles.heading, styles.headingOk]}>¡Correcto!</Text>
      ) : (
        <Text style={[styles.heading, styles.headingWrong]}>
          Era <Text style={styles.italic}>{correctItem.answer.name}</Text>
        </Text>
      )}
      {names !== '' && <Text style={styles.common}>{names}</Text>}
      {taxonomy !== '' && <Text style={styles.taxonomy}>{taxonomy}</Text>}

      {explanation && (
        <View style={styles.explain}>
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
      )}

      <Pressable onPress={onReport} accessibilityRole="link" style={styles.report} hitSlop={6}>
        <Text style={styles.reportText}>Reportar un problema</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: 1.5,
  },
  panelOk: { backgroundColor: colors.correctSoft, borderColor: colors.correctBorder },
  panelWrong: { backgroundColor: colors.wrongSoft, borderColor: colors.wrongBorder },
  heading: { fontSize: font.title, fontFamily: fonts.titleBold },
  headingOk: { color: colors.correct },
  headingWrong: { color: colors.wrong },
  italic: { fontFamily: fonts.italic },
  common: { fontSize: font.body, fontFamily: fonts.body, color: colors.text },
  taxonomy: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  explain: { marginTop: spacing.sm, gap: spacing.xs },
  body: { fontFamily: fonts.body, fontSize: font.body, color: colors.text, lineHeight: 22 },
  rank: { fontSize: font.body, color: colors.text, fontFamily: fonts.bodyBold },
  bullet: { fontFamily: fonts.body, fontSize: font.body, color: colors.text, lineHeight: 22, paddingLeft: spacing.xs },
  report: { alignSelf: 'flex-start', minHeight: touchMin - 8, justifyContent: 'center' },
  reportText: {
    fontFamily: fonts.body, fontSize: font.small,
    color: colors.textMuted,
    textDecorationLine: 'underline',
  },
});
