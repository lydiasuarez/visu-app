import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { showMessage } from '@/components/dialogs';
import { Screen } from '@/components/Screen';
import { examItems, getCatalog } from '@/core';
import { startSession, useStudy, type ChoiceLevel } from '@/session/store';
import { colors, font, fonts, radius, spacing, touchMin } from '@/theme';

const LEVELS: { level: 1 | 2 | 3 | 4; name: string; detail: string; enabled: boolean }[] = [
  { level: 1, name: 'Fácil', detail: '4 opciones muy diferentes', enabled: true },
  { level: 2, name: 'Intermedio', detail: '4 opciones parecidas', enabled: true },
  { level: 3, name: 'Difícil', detail: 'Escribe el género o el epíteto', enabled: false },
  { level: 4, name: 'Experto', detail: 'Escribe el nombre completo', enabled: false },
];

type SizeChoice = 10 | 20 | 'all';
const SIZES: SizeChoice[] = [10, 20, 'all'];

/** Selector de nivel y tamaño de sesión (modal en iOS/Android, ruta en la web). */
export default function LevelScreen() {
  const { topicId, topicName } = useLocalSearchParams<{ topicId?: string; topicName?: string }>();
  const { regionId } = useStudy();
  const [level, setLevel] = useState<ChoiceLevel>(1);
  const [size, setSize] = useState<SizeChoice>(10);

  const available = useMemo(
    () => (regionId ? examItems(getCatalog(), { regionId, topicId }).length : 0),
    [regionId, topicId],
  );

  if (!regionId) return <Redirect href="/" />;

  const close = () => (router.canGoBack() ? router.back() : router.replace('/topics'));

  const start = () => {
    const count = size === 'all' ? available : Math.min(size, available);
    const created = startSession({ regionId, topicId, level, size: count });
    if (created === 0) {
      showMessage('No hay preguntas', 'Este tema todavía no tiene especies de examen.');
      return;
    }
    router.push('/quiz');
  };

  return (
    <Screen
      title={topicName ?? 'Nivel'}
      backLabel="Cancelar"
      backIcon="close"
      onBack={close}
      footer={<Button label="Empezar" onPress={start} disabled={available === 0} />}
    >
      <Text style={styles.section}>Nivel</Text>
      {LEVELS.map((l) => {
        const selected = l.enabled && l.level === level;
        return (
          <Pressable
            key={l.level}
            disabled={!l.enabled}
            onPress={() => setLevel(l.level as ChoiceLevel)}
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled: !l.enabled }}
            style={({ pressed }) => [
              styles.card,
              selected && styles.cardSelected,
              !l.enabled && styles.cardLocked,
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.cardText}>
              <Text style={[styles.cardTitle, !l.enabled && styles.locked]}>
                Nivel {l.level} · {l.name}
              </Text>
              <Text style={styles.cardDetail}>{l.detail}</Text>
            </View>
            <Text style={l.enabled ? styles.radio : styles.soon}>
              {l.enabled ? (selected ? '●' : '○') : '🔒 próximamente'}
            </Text>
          </Pressable>
        );
      })}

      <Text style={styles.section}>Preguntas</Text>
      <View style={styles.sizes}>
        {SIZES.map((s) => {
          const selected = s === size;
          const label = s === 'all' ? `Todas (${available})` : String(s);
          return (
            <Pressable
              key={String(s)}
              onPress={() => setSize(s)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.size,
                selected && styles.sizeSelected,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.sizeText, selected && styles.sizeTextSelected]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      {typeof size === 'number' && size > available && (
        <Text style={styles.note}>Este tema tiene {available} especies: se usarán todas.</Text>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: {
    fontSize: font.small,
    fontFamily: fonts.bodyBold,
    color: colors.textMuted,
    textTransform: 'uppercase',
    marginTop: spacing.sm,
  },
  card: {
    minHeight: touchMin + 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  cardSelected: { borderColor: colors.primary, backgroundColor: colors.primarySoft },
  cardLocked: { backgroundColor: colors.disabledSoft, borderColor: colors.disabledSoft },
  pressed: { opacity: 0.75 },
  cardText: { flex: 1, gap: 2 },
  cardTitle: { fontSize: font.large, fontFamily: fonts.bodyBold, color: colors.text },
  cardDetail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  locked: { color: colors.disabled },
  radio: { fontFamily: fonts.body, fontSize: font.title, color: colors.primary },
  soon: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  sizes: { flexDirection: 'row', gap: spacing.sm },
  size: {
    flex: 1,
    minHeight: touchMin + 4,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  sizeSelected: { borderColor: colors.primary, backgroundColor: colors.primary },
  sizeText: { fontSize: font.body, fontFamily: fonts.bodyBold, color: colors.text },
  sizeTextSelected: { color: colors.primaryText },
  note: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
