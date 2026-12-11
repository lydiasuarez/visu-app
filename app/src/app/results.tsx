import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { commonNames, countOf } from '@/components/format';
import { IconTile } from '@/components/IconTile';
import { NoSession } from '@/components/NoSession';
import { PageIntro } from '@/components/PageIntro';
import { PhotoCover } from '@/components/PhotoCover';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { findItem, getCatalog, sessionExit, sessionScore, topicLabel } from '@/core';
import type { QuestionResult } from '@/core/types';
import { openSheet } from '@/features/recursos/navigation';
import { DailyComparison } from '@/features/resultados/DailyComparison';
import { MistakeRow } from '@/features/resultados/MistakeRow';
import { ScoreCard } from '@/features/resultados/ScoreCard';
import { repeatMistakes, useStudy } from '@/session/store';
import { colors, font, fonts, spacing } from '@/theme';

/** Resumen de la sesión (como en el diseño): resultado, fallos explicados y adónde seguir. */
export default function ResultsScreen() {
  const { session } = useStudy();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  // Sin respuestas (p. ej. tras salir del reto) no hay nada que resumir ni que revelar.
  if (!session || session.results.length === 0) {
    return <NoSession title="Resultados" message="No hay resultados todavía." />;
  }

  const catalog = getCatalog();
  const exit = sessionExit(session.origin, session.topicId);
  const score = sessionScore(session.results);
  const mistakes = session.results.filter((r) => !r.correct);
  const daily = session.origin === 'daily';
  const demo = session.origin === 'demo';

  const repeat = () => {
    if (repeatMistakes() > 0) router.replace('/quiz');
  };

  const footer = (
    <>
      {daily && (
        <Button label="Descubrir la ficha" onPress={() => openSheet(session.questions[0].itemId)} />
      )}
      {!daily && !demo && mistakes.length > 0 && <Button label="Repetir fallos" onPress={repeat} />}
      {/* En la demo, crear la cuenta es lo principal. */}
      <Button
        label={exit.label}
        variant={demo ? 'primary' : 'text'}
        onPress={() => router.dismissTo(exit.route)}
      />
    </>
  );

  return (
    // Sin "Atrás": volvería al test ya terminado; se sale con los botones de abajo.
    <Screen
      title={daily ? 'Reto del día' : demo ? 'Prueba sin cuenta' : 'Resumen de práctica'}
      // En el reto del día, como en el diseño, los botones van al final del
      // contenido (fijos abajo taparían la comparación).
      footer={daily ? undefined : footer}
      align={daily ? 'center' : 'start'}
    >
      {daily ? (
        <DailyReveal result={session.results[0]} />
      ) : (
        <>
          <PageIntro
            align="center"
            badge={<IconTile icon="spark" tone="lilac" size={64} tilted />}
            tone="lilac"
            eyebrow={demo ? 'Prueba completada' : 'Práctica completada'}
            title={demo ? 'Así se entrena en VISU' : 'Este ha sido tu resultado'}
            text={
              demo
                ? 'Crea tu cuenta gratis para elegir tu comunidad, practicar todo el temario y guardar tus sesiones.'
                : `${topicLabel(catalog, session.topicId)} · ${countOf(score.total, 'pregunta', 'preguntas')}`
            }
          />
          <ScoreCard score={score} />
        </>
      )}

      {/* En el reto del día, el fallo ya se explica en la comparación. */}
      {daily ? null : mistakes.length > 0 ? (
        <>
          <SectionHead
            title="Respuestas incorrectas"
            right={countOf(mistakes.length, 'fallo', 'fallos')}
          />
          <View style={styles.list}>
            {mistakes.map((r, i) => (
              <MistakeRow
                key={`${r.question.itemId}-${i}`}
                result={r}
                open={openIndex === i}
                onToggle={() => setOpenIndex(openIndex === i ? null : i)}
              />
            ))}
          </View>
        </>
      ) : (
        <Text style={styles.perfect}>¡Sin fallos!</Text>
      )}
      {daily && <View style={styles.actions}>{footer}</View>}
    </Screen>
  );
}

/** Reto del día: si se acertó y la especie revelada; si no, las dos comparadas. */
function DailyReveal({ result }: { result: QuestionResult }) {
  const catalog = getCatalog();
  const hit = result.correct;
  const item = findItem(catalog, result.question.itemId);
  const chosen = result.answeredItemId ? findItem(catalog, result.answeredItemId) : undefined;
  return (
    <>
      <PageIntro
        align="center"
        badge={
          <IconTile
            icon={hit ? 'check' : 'close'}
            tone={hit ? 'correct' : 'neutral'}
            size={64}
            tilted
          />
        }
        tone={hit ? 'correct' : 'neutral'}
        eyebrow="Reto completado"
        title={hit ? '¡Buen ojo!' : 'Hoy se te ha escapado'}
        text={
          hit
            ? 'Has reconocido la especie de hoy.'
            : 'No pasa nada: ahora ya tienes una pista más para recordarla.'
        }
      />
      {item && !hit && chosen ? (
        <DailyComparison correct={item} correctImageId={result.question.imageId} chosen={chosen} />
      ) : (
        item && (
          <PhotoCover
            imageId={result.question.imageId}
            eyebrow="La especie de hoy"
            title={item.answer.name}
            italicTitle
            detail={commonNames(item)}
            height={240}
          />
        )
      )}
    </>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  actions: { gap: spacing.sm, marginTop: spacing.sm },
  perfect: {
    fontSize: font.large,
    textAlign: 'center',
    color: colors.correct,
    fontFamily: fonts.bodyBold,
  },
});
