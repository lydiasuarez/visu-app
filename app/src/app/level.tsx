import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { ChoiceCard } from '@/components/ChoiceCard';
import { showMessage } from '@/components/dialogs';
import { PageIntro } from '@/components/PageIntro';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { SegmentedControl } from '@/components/SegmentedControl';
import { examItems, getCatalog, type FeedbackMode } from '@/core';
import { startSession, useStudy, type ChoiceLevel } from '@/session/store';
import { colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';
import { goBack } from '@/components/navigation';
import { especies } from '@/components/format';

const LEVELS: { level: 1 | 2 | 3 | 4; name: string; detail: string; enabled: boolean }[] = [
  { level: 1, name: 'Fácil', detail: '4 opciones muy diferentes', enabled: true },
  { level: 2, name: 'Intermedio', detail: '4 opciones parecidas', enabled: true },
  { level: 3, name: 'Difícil', detail: 'Escribe el género o el epíteto', enabled: false },
  { level: 4, name: 'Experto', detail: 'Escribe el nombre completo', enabled: false },
];

const FEEDBACK = [
  { value: 'immediate', label: 'Al momento' },
  { value: 'end', label: 'Al final' },
] as const satisfies readonly { value: FeedbackMode; label: string }[];

const FEEDBACK_DETAIL: Record<FeedbackMode, string> = {
  immediate: 'Ves si aciertas en cuanto eliges una opción.',
  end: 'Respondes todo y ves los aciertos al terminar.',
};

type SizeChoice = 10 | 20 | 30;
const SIZES: SizeChoice[] = [10, 20, 30];

/** Configurar práctica: dificultad, número de preguntas y cuándo corregir (como en el diseño). */
export default function LevelScreen() {
  const { topicId, topicName } = useLocalSearchParams<{ topicId?: string; topicName?: string }>();
  const { regionIds } = useStudy();
  const [level, setLevel] = useState<ChoiceLevel>(1);
  const [feedback, setFeedback] = useState<FeedbackMode>('immediate');
  const [size, setSize] = useState<SizeChoice>(10);

  const available = useMemo(
    () => examItems(getCatalog(), { regionIds, topicId }).length,
    [regionIds, topicId],
  );

  const close = () => goBack('/practicar');

  const start = () => {
    const count = Math.min(size, available);
    const created = startSession({ regionIds, topicId, level, feedback, size: count });
    if (created === 0) {
      showMessage('No hay preguntas', 'Este tema todavía no tiene especies de examen.');
      return;
    }
    router.push('/quiz');
  };

  return (
    <Screen
      title="Configurar práctica"
      backLabel="Cancelar"
      backIcon="close"
      onBack={close}
      footer={<Button label="Empezar práctica" onPress={start} disabled={available === 0} />}
    >
      <PageIntro
        eyebrow="Antes de empezar"
        title="Prepara tu sesión"
        text={`${topicName ?? 'Todo el temario'} · ${especies(available)}`}
      />

      <SectionHead title="Dificultad" />
      <View style={styles.group} accessibilityRole="radiogroup" accessibilityLabel="Dificultad">
        {LEVELS.map((l) => (
          <ChoiceCard
            key={l.level}
            number={l.level}
            title={l.name}
            detail={l.detail}
            selected={l.enabled && l.level === level}
            locked={!l.enabled}
            onPress={() => setLevel(l.level as ChoiceLevel)}
          />
        ))}
      </View>

      <SectionHead title="Número de preguntas" />
      <View
        style={styles.sizes}
        accessibilityRole="radiogroup"
        accessibilityLabel="Número de preguntas"
      >
        {SIZES.map((s) => {
          const selected = s === size;
          return (
            <Pressable
              key={s}
              onPress={() => setSize(s)}
              accessibilityRole="radio"
              accessibilityLabel={`${s} preguntas`}
              aria-checked={selected}
              style={({ pressed }) => [
                styles.size,
                selected && styles.sizeSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.sizeText, selected && styles.sizeTextSelected]}>{s}</Text>
            </Pressable>
          );
        })}
      </View>
      {available > 0 && size > available && (
        <Text style={styles.note}>
          Este tema tiene {especies(available)}: se usarán {available === 1 ? 'esa' : 'todas'}.
        </Text>
      )}

      <View style={styles.card}>
        <Text style={styles.cardTitle} accessibilityRole="header">
          ¿Cuándo quieres ver el resultado?
        </Text>
        <SegmentedControl
          label="Corrección"
          options={FEEDBACK}
          value={feedback}
          onChange={setFeedback}
        />
        <Text style={styles.note}>{FEEDBACK_DETAIL[feedback]}</Text>
      </View>
    </Screen>
  );
}

const SIZE_SHADOW = 3;

const styles = StyleSheet.create({
  group: { gap: spacing.sm },
  pressed: { opacity: 0.75 },
  sizes: { flexDirection: 'row', gap: spacing.sm },
  size: {
    flex: 1,
    minHeight: touchMin,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(SIZE_SHADOW),
  },
  sizeSelected: {
    borderColor: colors.primaryInk,
    backgroundColor: colors.primarySoft,
    ...solidShadow(SIZE_SHADOW, colors.primaryBorder),
  },
  sizeText: { fontSize: font.large, fontFamily: fonts.black, color: colors.textMuted },
  sizeTextSelected: { color: colors.primaryInk },
  note: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  card: {
    gap: spacing.md,
    marginTop: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(4),
  },
  cardTitle: { fontFamily: fonts.title, fontSize: font.large, color: colors.text },
});
