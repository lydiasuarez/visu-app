import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { heading } from '@/components/heading';
import { Icon } from '@/components/Icon';
import { IconTile } from '@/components/IconTile';
import { photoSource } from '@/components/imageSource';
import { dailyComparison, getCatalog } from '@/core';
import type { Item } from '@/core/types';
import { border, colors, font, fonts, overline, radius, solidShadow, spacing } from '@/theme';

const PHOTO_HEIGHT = 133;
const RANK_COLUMN = 72;

interface Props {
  correct: Item;
  /** Foto con la que se preguntó (la de la especie correcta). */
  correctImageId: string;
  chosen: Item;
}

/** Reto del día fallado: las dos especies lado a lado y en qué se diferencian. */
export function DailyComparison({ correct, correctImageId, chosen }: Props) {
  const { rows, shared, clue } = dailyComparison(getCatalog(), correct.id, chosen.id);
  return (
    <View style={styles.wrap}>
      <View style={styles.heading}>
        <Text style={styles.eyebrow}>Mira la diferencia</Text>
        <Text style={styles.title} {...heading(2)}>
          Se parecen, pero no son lo mismo
        </Text>
        <Text style={styles.lead}>Fíjate en la foto de cada una.</Text>
      </View>

      <View style={styles.cards}>
        <SpeciesCard item={correct} imageId={correctImageId} isCorrect />
        <SpeciesCard item={chosen} imageId={chosen.image_ids[0]} />
      </View>

      {/* Solo si el catálogo explica este par concreto. */}
      {clue && (
        <View style={styles.clue}>
          <IconTile icon="spark" tone="lilac" size={40} />
          <View style={styles.clueText}>
            <Text style={styles.clueEyebrow}>Pista visual</Text>
            <Text style={styles.clueBody}>{clue.text}</Text>
            {clue.tips.map((tip) => (
              <Text key={tip} style={styles.clueBody}>
                • {tip}
              </Text>
            ))}
          </View>
        </View>
      )}

      <View style={styles.table}>
        {/* Cada fila ya dice cuál es cuál: la cabecera solo es visual. */}
        <View
          style={[styles.row, styles.headRow]}
          aria-hidden
          importantForAccessibility="no-hide-descendants"
        >
          <View style={styles.rankCell} />
          <Text style={[styles.cell, styles.headCell]}>Correcta</Text>
          <Text style={[styles.cell, styles.headCell, styles.chosenHead]}>Elegiste</Text>
        </View>
        {rows.map((row) => (
          <View
            key={row.rank}
            style={styles.row}
            accessible
            accessibilityLabel={`${row.rank}: ${row.correct} la correcta, ${row.chosen} la que elegiste`}
          >
            <Text style={[styles.rankCell, styles.rankText]}>{row.rank}</Text>
            <Text style={[styles.cell, styles.correctCell, row.italic && styles.latin]}>
              {row.correct}
            </Text>
            <Text style={[styles.cell, styles.chosenCell, row.italic && styles.latin]}>
              {row.chosen}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.shared}>
        <Icon name="check" size={14} color={colors.correctBorder} />
        <Text style={styles.sharedText}>
          {shared.text}{' '}
          <Text style={[styles.sharedName, shared.italic && styles.latin]}>{shared.name}</Text>
        </Text>
      </View>
    </View>
  );
}

function SpeciesCard({
  item,
  imageId,
  isCorrect = false,
}: {
  item: Item;
  imageId: string | undefined;
  isCorrect?: boolean;
}) {
  const caption = isCorrect ? 'La correcta' : 'Tu elección';
  // Solo el primer nombre común, como en el diseño (la lista entera ocupa mucho).
  const names = item.common_names_es[0] ?? '';
  return (
    // Se lee como una sola cosa: «La correcta: Arenicola marina, gusana de mar».
    <View
      style={[styles.card, isCorrect ? styles.cardCorrect : styles.cardChosen]}
      accessible
      accessibilityLabel={`${caption}: ${item.answer.name}${names ? `, ${names}` : ''}`}
    >
      <View style={styles.photo}>
        {imageId && (
          <Image source={photoSource(imageId)} style={styles.photoImage} contentFit="cover" />
        )}
      </View>
      <View style={[styles.tag, isCorrect ? styles.tagCorrect : styles.tagChosen]}>
        {isCorrect ? (
          <Icon name="check" size={12} color={colors.correct} />
        ) : (
          <Icon name="close" size={12} color={colors.wrong} />
        )}
        <Text style={[styles.tagText, { color: isCorrect ? colors.correct : colors.wrong }]}>
          {caption}
        </Text>
      </View>
      <Text style={styles.cardName}>{item.answer.name}</Text>
      {names !== '' && <Text style={styles.cardCommon}>{names}</Text>}
    </View>
  );
}

const CARD_SHADOW = 4;

const styles = StyleSheet.create({
  wrap: { gap: spacing.md },
  heading: { gap: spacing.xxs },
  eyebrow: { ...overline, color: colors.correct },
  title: { fontFamily: fonts.titleBold, fontSize: font.title, color: colors.text },
  lead: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },

  cards: { flexDirection: 'row', gap: spacing.sm },
  card: {
    flex: 1,
    overflow: 'hidden',
    borderWidth: border.regular,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    paddingBottom: spacing.sm,
  },
  cardCorrect: {
    borderColor: colors.primaryBorder,
    ...solidShadow(CARD_SHADOW, colors.correctSoft),
  },
  cardChosen: { borderColor: colors.wrongBorder, ...solidShadow(CARD_SHADOW, colors.wrongSoft) },
  photo: {
    height: PHOTO_HEIGHT,
    backgroundColor: colors.photoBackground,
    borderBottomWidth: border.thick,
    borderBottomColor: colors.border,
  },
  photoImage: { width: '100%', height: '100%' },
  tag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xxs,
    marginTop: spacing.sm,
    marginHorizontal: spacing.sm,
    paddingHorizontal: spacing.xs,
    paddingVertical: spacing.xxs,
    borderRadius: radius.sm,
  },
  tagCorrect: { backgroundColor: colors.correctSoft },
  tagChosen: { backgroundColor: colors.wrongSoft },
  tagText: { ...overline, fontFamily: fonts.black, fontSize: font.tiny },
  cardName: {
    marginTop: spacing.xs,
    marginHorizontal: spacing.sm,
    fontFamily: fonts.italic,
    fontSize: font.small,
    color: colors.text,
  },
  cardCommon: {
    marginHorizontal: spacing.sm,
    fontFamily: fonts.body,
    fontSize: font.tiny,
    color: colors.textMuted,
  },

  clue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderWidth: border.regular,
    borderColor: colors.lilac,
    borderRadius: radius.xl,
    backgroundColor: colors.lilacSoft,
  },
  clueText: { flex: 1, gap: spacing.xxs },
  clueEyebrow: { ...overline, fontFamily: fonts.black, color: colors.lilacInk },
  clueBody: { fontFamily: fonts.body, fontSize: font.small, color: colors.text },

  table: {
    overflow: 'hidden',
    borderWidth: border.regular,
    borderColor: colors.border,
    borderRadius: radius.xl,
    backgroundColor: colors.surface,
    ...solidShadow(CARD_SHADOW),
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 40,
    borderTopWidth: border.thin,
    borderTopColor: colors.border,
  },
  headRow: { borderTopWidth: 0, minHeight: 34, backgroundColor: colors.background },
  rankCell: { width: RANK_COLUMN, paddingLeft: spacing.sm },
  // Como en el diseño: «Filo», sin mayúsculas.
  rankText: { fontFamily: fonts.black, fontSize: font.tiny, color: colors.textMuted },
  cell: {
    flex: 1,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    fontFamily: fonts.bodyBold,
    fontSize: font.small,
  },
  headCell: { fontSize: font.tiny, color: colors.textMuted },
  chosenHead: { color: colors.wrong },
  correctCell: { color: colors.correct },
  chosenCell: { color: colors.wrong, borderLeftWidth: border.thin, borderLeftColor: colors.border },

  shared: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  sharedName: { fontFamily: fonts.bodyBold, color: colors.text },
  // Nombres científicos (el género), en cursiva.
  latin: { fontFamily: fonts.italic },
  sharedText: { flex: 1, fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
