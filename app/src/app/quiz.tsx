import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { askConfirm, showMessage } from '@/components/dialogs';
import { FeedbackPanel } from '@/components/FeedbackPanel';
import { regionNames } from '@/components/format';
import { Announcer } from '@/components/Announcer';
import { OptionButton } from '@/components/OptionButton';
import { ProgressBar } from '@/components/ProgressBar';
import { QuizPhoto } from '@/components/QuizPhoto';
import { Screen } from '@/components/Screen';
import { checkChoice, choiceOptionState, explainMistake, getCatalog } from '@/core';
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

/** Tras comprobar, se ignora "Siguiente" durante este tiempo (doble toque). */
const DOUBLE_TAP_MS = 400;

/** Milisegundos transcurridos desde `start` (solo se llama desde eventos). */
function msSince(start: number): number {
  return Date.now() - start;
}

function QuizRunner({ session }: { session: StudySession }) {
  const catalog = useMemo(() => getCatalog(), []);
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [checked, setChecked] = useState(false);
  const [showWhy, setShowWhy] = useState(false);
  const shownAt = useRef(0);
  const checkedAt = useRef(0);

  // Momento en que se muestra cada pregunta (para medir el tiempo de respuesta).
  useEffect(() => {
    shownAt.current = Date.now();
  }, [index]);

  const question = session.questions[index];
  const total = session.questions.length;
  const isLast = index + 1 >= total;
  const item = catalog.items.find((i) => i.id === question.itemId);
  const nameOf = (id: string) => catalog.items.find((i) => i.id === id)?.answer.name ?? id;

  const failed = checked && selectedId !== null && !checkChoice(question, selectedId);
  const explanation = useMemo(
    () => (failed && selectedId ? explainMistake(catalog, question.itemId, selectedId) : undefined),
    [catalog, question, selectedId, failed],
  );

  const check = () => {
    if (!selectedId || checked) return;
    setChecked(true);
    checkedAt.current = Date.now();
    recordResult({
      question,
      answeredItemId: selectedId,
      correct: checkChoice(question, selectedId),
      ms: msSince(shownAt.current),
    });
  };

  const next = () => {
    // "Siguiente" aparece donde estaba "Comprobar": un doble toque rápido no
    // debe saltarse la corrección.
    if (msSince(checkedAt.current) < DOUBLE_TAP_MS) return;
    if (isLast) {
      router.replace('/results');
      return;
    }
    setIndex(index + 1);
    setSelectedId(null);
    setChecked(false);
    setShowWhy(false);
  };

  const quit = async () => {
    const ok = await askConfirm(
      '¿Salir del test?',
      'Se perderá el progreso de esta sesión.',
      'Salir',
    );
    if (ok) router.dismissTo('/topics');
  };

  const report = () => showMessage('Gracias', 'Gracias, se guardará en una próxima versión.');

  // Sin cartel visual de resultado (basta con marcar las opciones), pero el
  // lector de pantalla sí debe enterarse.
  const announcement = !checked
    ? ''
    : failed
      ? `Incorrecto. Era ${nameOf(question.itemId)}`
      : 'Correcto';

  return (
    <Screen
      // Nueva pregunta = pantalla nueva: vuelve arriba y descarta la foto anterior.
      key={index}
      backLabel="Salir"
      backIcon="close"
      onBack={quit}
      center={
        <View style={styles.progress}>
          {/* El lector de pantalla ya oye la barra de progreso. */}
          <Text style={styles.progressText} aria-hidden>
            <Text style={styles.progressNow}>{index + 1}</Text> de {total}
          </Text>
          <ProgressBar value={index + 1} max={total} label={`Pregunta ${index + 1} de ${total}`} />
        </View>
      }
      footer={
        checked ? (
          <Button label={isLast ? 'Ver resultados' : 'Siguiente pregunta'} onPress={next} />
        ) : (
          <Button label="Comprobar respuesta" onPress={check} disabled={!selectedId} />
        )
      }
    >
      <QuizPhoto imageId={question.imageId} regions={item ? regionNames(catalog, item) : []} />
      <View style={styles.titleBlock}>
        <Chip label={`Nivel ${session.level}`} uppercase />
        <Text style={styles.title} accessibilityRole="header">
          ¿Qué especie es?
        </Text>
        <Text style={styles.subtitle}>Selecciona la respuesta correcta</Text>
      </View>
      <View style={styles.options} accessibilityRole="radiogroup" accessibilityLabel="Opciones">
        {question.options.map((id, i) => (
          <OptionButton
            key={id}
            letter={String.fromCharCode(65 + i)}
            label={nameOf(id)}
            state={choiceOptionState(question, id, selectedId, checked)}
            chosen={id === selectedId}
            locked={checked}
            onPress={() => setSelectedId(id)}
          />
        ))}
      </View>
      {explanation &&
        item &&
        (showWhy ? (
          <FeedbackPanel correctItem={item} explanation={explanation} />
        ) : (
          <Button label="Ver por qué" variant="text" onPress={() => setShowWhy(true)} />
        ))}
      <Button label="Reportar un problema" variant="link" icon="flag" onPress={report} />
      <Announcer message={announcement} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  progress: { gap: spacing.xs },
  progressText: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  progressNow: { fontFamily: fonts.bodyBold, color: colors.text },
  options: { gap: spacing.md },
  titleBlock: { gap: spacing.xs, marginTop: spacing.sm },
  title: { fontFamily: fonts.titleBold, fontSize: font.heading, color: colors.text },
  subtitle: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  empty: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
});
