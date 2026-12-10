import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import type { explainMistake } from '@/core';
import type { Item } from '@/core/types';
import { border, colors, font, fonts, radius, solidShadow, spacing } from '@/theme';

import { commonNames, sharedRankText, taxonomySummary } from './format';
import { heading } from './heading';
import { photoSource } from './imageSource';

type Explanation = ReturnType<typeof explainMistake>;

interface Props {
  correctItem: Item;
  /** Foto de la pregunta (la de la especie correcta). */
  correctImageId: string;
  explanation: Explanation;
}

/** Explicación de un fallo: cuál era, qué se eligió y en qué se diferencian. */
export function FeedbackPanel({ correctItem, correctImageId, explanation }: Props) {
  const chosenImageId = explanation.chosen.image_ids[0];
  const names = commonNames(correctItem);
  const taxonomy = taxonomySummary(correctItem);

  return (
    <View style={styles.card}>
      <Text style={styles.eyebrow} {...heading(2)}>
        Respuesta correcta
      </Text>
      <Text style={styles.name}>{correctItem.answer.name}</Text>
      {names !== '' && <Text style={styles.common}>{names}</Text>}
      {taxonomy !== '' && <Text style={styles.taxonomy}>{taxonomy}</Text>}

      {chosenImageId ? (
        <>
          <View style={styles.divider} />
          <Text style={styles.eyebrow} {...heading(2)}>
            No la confundas con
          </Text>
          <View style={styles.compare}>
            <ComparePhoto
              imageId={correctImageId}
              name={correctItem.answer.name}
              caption="La correcta"
            />
            <ComparePhoto
              imageId={chosenImageId}
              name={explanation.chosen.answer.name}
              caption="La que elegiste"
            />
          </View>
        </>
      ) : null}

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

/** Foto pequeña con el nombre debajo, para comparar dos especies. */
function ComparePhoto({
  imageId,
  name,
  caption,
}: {
  imageId: string;
  name: string;
  caption: string;
}) {
  return (
    // Se lee como una sola cosa: "La correcta: Sabella spallanzanii".
    <View style={styles.compareItem} accessible accessibilityLabel={`${caption}: ${name}`}>
      <Image source={photoSource(imageId)} style={styles.comparePhoto} contentFit="contain" />
      <Text style={styles.compareName}>{name}</Text>
      <Text style={styles.compareCaption}>{caption}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.xl,
    padding: spacing.lg,
    gap: spacing.xs,
    borderWidth: border.regular,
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
  compare: { flexDirection: 'row', gap: spacing.sm },
  compareItem: { flex: 1, gap: spacing.xxs },
  comparePhoto: {
    width: '100%',
    aspectRatio: 4 / 3,
    borderRadius: radius.md,
    backgroundColor: colors.photoBackground,
  },
  compareName: {
    fontFamily: fonts.italic,
    fontSize: font.body,
    color: colors.text,
    marginTop: spacing.xs,
  },
  compareCaption: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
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
