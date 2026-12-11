import { router } from 'expo-router';
import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import { Announcer } from '@/components/Announcer';
import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { askConfirm } from '@/components/dialogs';
import { FeedbackPanel } from '@/components/FeedbackPanel';
import { regionNames } from '@/components/format';
import { heading } from '@/components/heading';
import { NoSession } from '@/components/NoSession';
import { OptionButton } from '@/components/OptionButton';
import { ProgressBar } from '@/components/ProgressBar';
import { QuizPhoto } from '@/components/QuizPhoto';
import { Screen } from '@/components/Screen';
import {
  checkChoice,
  choiceOptionState,
  dailyGroup,
  explainMistake,
  getCatalog,
  sessionExit,
} from '@/core';
import { ReportSheet } from '@/features/reportes/ReportSheet';
import { recordResult, useAccount, useStudy, type StudySession } from '@/session/store';
import { colors, font, fonts, spacing } from '@/theme';

/** Pregunta tras pregunta de la sesión actual. */
export default function QuizScreen() {
  const { session } = useStudy();

  // Una sesión ya respondida entera (p. ej. el reto del día reabierto para ver
  // su resultado) no se puede volver a contestar.
  const [doneOnArrival] = useState(() => isAnswered(session));
  if (!session || session.questions.length === 0 || doneOnArrival) {
    return <NoSession title="Test" message="No hay ninguna sesión en marcha." />;
  }
  // La key reinicia el estado local al empezar otra sesión (p. ej. "Repetir fallos").
  return <QuizRunner key={session.id} session={session} />;
}

function isAnswered(session: StudySession | null): boolean {
  return (
    session !== null &&
    session.questions.length > 0 &&
    session.questions.every((_, i) => session.results[i] !== undefined)
  );
}

/** Milisegundos transcurridos desde `start` (solo se llama desde eventos). */
function msSince(start: number): number {
  return Date.now() - start;
}

/** Tiempo que se ve la corrección del reto del día antes de ir al resultado. */
const DAILY_REVEAL_MS = 900;

function QuizRunner({ session }: { session: StudySession }) {
  const catalog = getCatalog();
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showWhy, setShowWhy] = useState(false);
  const [reporting, setReporting] = useState(false);
  const account = useAccount();
  const shownAt = useRef(0);
  // Evita navegar dos veces a resultados con un doble toque.
  const leaving = useRef(false);
  // Reto del día: al responder se va solo al resultado (sin "Ver resultados").
  const daily = session.origin === 'daily';
  const autoLeave = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(autoLeave.current ?? undefined), []);

  // Momento en que se muestra cada pregunta (para medir el tiempo de respuesta).
  useEffect(() => {
    shownAt.current = Date.now();
  }, [index]);

  const question = session.questions[index];
  const total = session.questions.length;
  const isLast = index + 1 >= total;
  const item = catalog.items.find((i) => i.id === question.itemId);
  const nameOf = (id: string) => catalog.items.find((i) => i.id === id)?.answer.name ?? id;

  // Al momento: elegir = responder (se corrige ya y no se puede cambiar).
  // Al final: se elige (se puede cambiar) y "Siguiente" guarda sin corregir.
  const immediate = session.feedback === 'immediate';
  const revealed = immediate && selectedId !== null;
  const failed = revealed && !checkChoice(question, selectedId);
  const explanation =
    failed && selectedId ? explainMistake(catalog, question.itemId, selectedId) : undefined;

  const record = (answerId: string) => {
    recordResult(index, {
      question,
      answeredItemId: answerId,
      correct: checkChoice(question, answerId),
      ms: msSince(shownAt.current),
    });
  };

  const choose = (id: string) => {
    if (revealed) return;
    setSelectedId(id);
    if (immediate) record(id);
    if (daily && !leaving.current) {
      leaving.current = true;
      // Una pausa breve para ver qué opción era la buena antes de saltar.
      autoLeave.current = setTimeout(() => router.replace('/results'), DAILY_REVEAL_MS);
    }
  };

  const next = () => {
    if (!selectedId || leaving.current) return;
    if (!immediate) record(selectedId);
    if (isLast) {
      leaving.current = true;
      router.replace('/results');
      return;
    }
    setIndex(index + 1);
    setSelectedId(null);
    setShowWhy(false);
  };

  const quit = async () => {
    const ok = await askConfirm(
      '¿Salir del test?',
      'Se perderá el progreso de esta sesión.',
      'Salir',
    );
    if (ok) router.dismissTo(sessionExit(session.origin, session.topicId).route);
  };

  const subtitle = daily
    ? failed
      ? 'Respuesta incorrecta. Ahora podrás comparar ambas especies.'
      : revealed
        ? '¡Correcto!'
        : 'Elige entre las dos: se corrige al momento'
    : immediate
      ? 'Elige una opción: se corrige al momento'
      : 'Elige una opción. Verás los aciertos al terminar';

  // Atrás en Android = «Salir» (con su aviso), salvo con la hoja de avisos
  // abierta, que se cierra ella. Una sola suscripción, siempre con lo último.
  const onBack = useEffectEvent(() => {
    // En el reto ya respondido no se pierde nada: se espera al salto al resultado.
    if (!reporting && !(daily && revealed)) void quit();
    return true;
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => onBack());
    return () => sub.remove();
  }, []);

  // Sin cartel visual de resultado (basta con marcar las opciones), pero el
  // lector de pantalla sí debe enterarse.
  const announcement = !revealed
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
      overlay={
        reporting && (
          <ReportSheet
            itemId={question.itemId}
            imageId={question.imageId}
            onClose={() => setReporting(false)}
          />
        )
      }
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
        daily ? undefined : (
          <Button
            label={isLast ? 'Ver resultados' : 'Siguiente'}
            onPress={next}
            disabled={!selectedId}
          />
        )
      }
    >
      <QuizPhoto
        imageId={question.imageId}
        // En el reto del día, el grupo (p. ej. «Anélidos») en vez de la comunidad.
        regions={
          !item
            ? []
            : daily
              ? [dailyGroup(catalog, item)].filter((g): g is string => g !== null)
              : regionNames(catalog, item, session.regionIds)
        }
      />
      <View style={styles.titleBlock}>
        <Chip label={`Nivel ${session.level}`} uppercase />
        <Text style={styles.title} {...heading(1)}>
          ¿Qué especie es?
        </Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
      <View
        style={styles.options}
        accessibilityRole="radiogroup"
        accessibilityLabel="Opciones"
        accessibilityHint={immediate ? 'Al elegir una opción se corrige la respuesta' : undefined}
      >
        {question.options.map((id, i) => (
          <OptionButton
            key={id}
            letter={String.fromCharCode(65 + i)}
            label={nameOf(id)}
            state={choiceOptionState(question, id, selectedId, revealed)}
            chosen={id === selectedId}
            locked={revealed}
            onPress={() => choose(id)}
          />
        ))}
      </View>
      {/* En el reto del día la explicación sale en el resultado. */}
      {!daily &&
        explanation &&
        item &&
        (showWhy ? (
          <FeedbackPanel
            correctItem={item}
            correctImageId={question.imageId}
            explanation={explanation}
          />
        ) : (
          <Button label="Ver por qué" variant="text" onPress={() => setShowWhy(true)} />
        ))}
      {/* Avisar necesita cuenta (en la demo no hay). En el reto del día se salta
          solo al resultado: allí no da tiempo (se puede avisar desde la ficha). */}
      {account.signedIn && !daily && (
        <Button
          label="Reportar un problema"
          variant="link"
          icon="flag"
          onPress={() => setReporting(true)}
        />
      )}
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
});
