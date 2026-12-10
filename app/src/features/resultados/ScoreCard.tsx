import { StyleSheet, Text, View } from 'react-native';

import { ScoreRing } from '@/components/ScoreRing';
import type { SessionScore } from '@/core';
import { border, colors, font, fonts, radius, solidShadow, spacing } from '@/theme';

/** Tarjeta de resultado: anillo de precisión, aciertos y fallos (sin puntos ni XP). */
export function ScoreCard({ score }: { score: SessionScore }) {
  const { hits, misses, total, pct } = score;
  return (
    <View
      style={styles.card}
      accessible
      // Con rol, el lector de pantalla lee el resumen (un div con solo aria-label se ignora).
      role="img"
      accessibilityLabel={`${hits} de ${total} aciertos, ${pct} %. ${misses} ${misses === 1 ? 'fallo' : 'fallos'}.`}
    >
      <ScoreRing pct={pct} label="Precisión" />
      <View style={styles.stats}>
        <Stat value={hits} label="Aciertos" />
        <View style={styles.divider} />
        <Stat value={misses} label="Fallos" />
      </View>
    </View>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.value}>{value}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: border.regular,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(4),
  },
  stats: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  stat: { flex: 1, alignItems: 'center', gap: spacing.xxs },
  divider: { width: border.thin, alignSelf: 'stretch', backgroundColor: colors.border },
  value: { fontFamily: fonts.titleBold, fontSize: font.title, color: colors.text },
  label: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
