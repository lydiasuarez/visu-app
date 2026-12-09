import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { askConfirm, showMessage } from '@/components/dialogs';
import { FeedbackPanel } from '@/components/FeedbackPanel';
import { regionNames } from '@/components/format';
import { OptionButton, type OptionState } from '@/components/OptionButton';
import { QuizPhoto } from '@/components/QuizPhoto';
import { Screen } from '@/components/Screen';
import { checkChoice, explainMistake, getCatalog } from '@/core';
import { recordResult, useStudy, type StudySession } from '@/session/store';
import { colors, font, fonts, spacing } from '@/theme';

/** Pregunta tras pregunta de la sesión actual. */
export default function QuizScreen() {
  const { session } = useStudy();

  if (!session || session.questions.length === 0) {
    return (
      <Screen title="Test">
        <Text style={styles.empty}>No hay ninguna sesión en marcha.</Text>
        <Button label="Ir a inicio" onPress={() => router.replace('/')} />
      </Screen>
    );
  }
  // La key reinicia el estado local al empezar otra sesión (p. ej. "Repetir fallos").
  return <QuizRunner key={session.id} session={session} />;
}

/** Milisegundos transcurridos desde `start` (solo se llama desde eventos). */
function msSince(start: number): number {
  return Date.now() - start;
}

function QuizRunner({ session }: { session: StudySession }) {
  const catalog = useMemo(() => getCatalog(), []);
  const { height } = useWindowDimensions();
  const [index, setIndex] = useState(0);
  const [chosenId, setChosenId] = useState<string | null>(null);
  const shownAt = useRef(0);

  // Momento en que se muestra cada pregunta (para medir el tiempo de respuesta).
  useEffect(() => {
    shownAt.current = Date.now();
  }, [index]);

  const question = session.questions[index];
  const total = session.questions.length;
  const item = catalog.items.find((i) => i.id === question.itemId);
  const nameOf = (id: string) => catalog.items.find((i) => i.id === id)?.answer.name ?? id;

  const answered = chosenId !== null;
  const correct = answered && checkChoice(question, chosenId);
  const explanation = useMemo(
    () =>
      chosenId && !checkChoice(question, chosenId)
        ? explainMistake(catalog, question.itemId, chosenId)
        : undefined,
    [catalog, question, chosenId],
  );

  const choose = (optionId: string) => {
    if (answered) return;
    setChosenId(optionId);
    recordResult({
      question,
      answeredItemId: optionId,
      correct: checkChoice(question, optionId),
      ms: msSince(shownAt.current),
    });
  };

  const next = () => {
    if (index + 1 >= total) {
      router.replace('/results');
      return;
    }
    setIndex(index + 1);
    setChosenId(null);
  };

  const quit = async () => {
    const ok = await askConfirm('¿Salir del test?', 'Se perderá el progreso de esta sesión.', 'Salir');
    if (ok) router.dismissTo('/topics');
  };

  const report = () =>
    showMessage('Gracias', 'Gracias, se guardará en una próxima versión.');

  const optionState = (id: string): OptionState => {
    if (!answered) return 'idle';
    if (id === question.itemId) return 'correct';
    if (id === chosenId) return 'wrong';
    return 'dimmed';
  };

  return (
    <Screen
      title={`${index + 1}/${total}`}
      backLabel="Salir"
      backIcon="close"
      onBack={quit}
      right={<Chip label={`Nivel ${session.level}`} />}
      footer={
        answered ? (
          <Button label={index + 1 >= total ? 'Ver resultados' : 'Siguiente'} onPress={next} />
        ) : undefined
      }
    >
      <View style={styles.photoBleed}>
        <QuizPhoto
          imageId={question.imageId}
          height={Math.round(Math.min(height * 0.42, 440))}
          regions={item ? regionNames(catalog, item) : []}
        />
      </View>
      <Text style={styles.prompt}>¿Qué especie es?</Text>
      {question.options.map((id) => (
        <OptionButton
          key={id}
          label={nameOf(id)}
          state={optionState(id)}
          locked={answered}
          onPress={() => choose(id)}
        />
      ))}
      {answered && item && (
        <FeedbackPanel
          correctItem={item}
          explanation={correct ? undefined : explanation}
          onReport={report}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // La foto ocupa todo el ancho (anula el padding del contenido).
  photoBleed: { marginHorizontal: -spacing.lg, marginTop: -spacing.lg },
  prompt: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted, marginTop: spacing.xs },
  empty: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
});
