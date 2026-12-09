import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { commonNames, taxonomySummary } from '@/components/format';
import { photoSource } from '@/components/imageSource';
import { Screen } from '@/components/Screen';
import { getCatalog } from '@/core';
import { repeatMistakes, useStudy } from '@/session/store';
import { colors, font, fonts, radius, spacing, touchMin } from '@/theme';

/** Resultados de la sesión: puntuación y lista de fallos. */
export default function ResultsScreen() {
  const { session } = useStudy();
  const catalog = useMemo(() => getCatalog(), []);
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const backToTopics = () => router.dismissTo('/topics');

  if (!session) {
    return (
      <Screen title="Resultados">
        <Text style={styles.muted}>No hay resultados todavía.</Text>
        <Button label="Ir a inicio" onPress={() => router.replace('/')} />
      </Screen>
    );
  }

  const results = session.results;
  const hits = results.filter((r) => r.correct).length;
  const mistakes = results.filter((r) => !r.correct);
  const pct = results.length ? Math.round((hits / results.length) * 100) : 0;
  const nameOf = (id?: string) =>
    (id && catalog.items.find((i) => i.id === id)?.answer.name) || '—';

  const repeat = () => {
    if (repeatMistakes() > 0) router.replace('/quiz');
  };

  return (
    <Screen
      title="Resultados"
      footer={
        <>
          {mistakes.length > 0 && <Button label="Repetir fallos" onPress={repeat} />}
          <Button label="Volver a temas" variant="secondary" onPress={backToTopics} />
        </>
      }
    >
      <View style={styles.scoreBox}>
        <Text style={styles.score}>
          {hits}/{results.length}
        </Text>
        <Text style={styles.muted}>
          {pct}% de aciertos · Nivel {session.level}
        </Text>
      </View>

      {mistakes.length === 0 ? (
        <Text style={styles.perfect}>¡Sin fallos! 🎉</Text>
      ) : (
        <>
          <Text style={styles.section}>Fallos ({mistakes.length})</Text>
          {mistakes.map((r, i) => {
            const item = catalog.items.find((it) => it.id === r.question.itemId);
            const open = openIndex === i;
            return (
              <Pressable
                key={`${r.question.itemId}-${i}`}
                onPress={() => setOpenIndex(open ? null : i)}
                accessibilityRole="button"
                accessibilityState={{ expanded: open }}
                style={styles.mistake}
              >
                <View style={styles.mistakeHeader}>
                  <View style={styles.flex}>
                    <Text style={styles.correctName}>{item?.answer.name ?? r.question.itemId}</Text>
                    <Text style={styles.chosen}>
                      Respondiste <Text style={styles.italic}>{nameOf(r.answeredItemId)}</Text>
                    </Text>
                  </View>
                  <Text style={styles.chevron}>{open ? '▴' : '▾'}</Text>
                </View>
                {open && (
                  <View style={styles.detail}>
                    <Image
                      source={photoSource(r.question.imageId)}
                      style={styles.photo}
                      contentFit="contain"
                    />
                    {item && commonNames(item) !== '' && (
                      <Text style={styles.common}>{commonNames(item)}</Text>
                    )}
                    {item && <Text style={[styles.muted, styles.pad]}>{taxonomySummary(item)}</Text>}
                  </View>
                )}
              </Pressable>
            );
          })}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scoreBox: {
    alignItems: 'center',
    paddingVertical: spacing.xl,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  score: { fontSize: 48, fontFamily: fonts.titleBold, color: colors.primary },
  muted: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  perfect: { fontSize: font.large, textAlign: 'center', color: colors.correct, fontFamily: fonts.bodyBold },
  section: {
    fontSize: font.small,
    fontFamily: fonts.bodyBold,
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
  },
  mistake: {
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  mistakeHeader: {
    minHeight: touchMin + 8,
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing.md,
    gap: spacing.sm,
  },
  correctName: { fontSize: font.large, fontFamily: fonts.italic, color: colors.text },
  chosen: { fontFamily: fonts.body, fontSize: font.small, color: colors.wrong },
  italic: { fontFamily: fonts.italic },
  chevron: { fontFamily: fonts.body, fontSize: font.large, color: colors.textMuted },
  detail: { gap: spacing.xs, paddingBottom: spacing.md },
  photo: { width: '100%', height: 240, backgroundColor: colors.photoBackground },
  pad: { paddingHorizontal: spacing.md },
  common: {
    fontSize: font.body,
    fontFamily: fonts.body,
    color: colors.text,
    paddingHorizontal: spacing.md,
  },
});
