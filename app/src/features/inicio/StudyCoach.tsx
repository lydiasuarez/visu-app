import { Image } from 'expo-image';
import { StyleSheet, Text, View } from 'react-native';

import { border, colors, font, fonts, overline, radius, solidShadow, spacing } from '@/theme';

const MASCOT = require('../../../assets/icon.png');
const MASCOT_SIZE = 72;

/** Tarjeta rosa del pollito, el compañero de estudio. */
export function StudyCoach() {
  return (
    <View style={styles.coach}>
      <Image source={MASCOT} style={styles.mascot} accessible={false} />
      <View style={styles.coachText}>
        <Text style={styles.coachEyebrow}>Tu compañero de estudio</Text>
        <Text style={styles.coachTitle}>¡Hay algo interesante bajo la lupa!</Text>
        <Text style={styles.coachDetail}>
          Completa el reto de hoy y descubre una especie del temario.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  coach: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: border.regular,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
    ...solidShadow(4, colors.accent),
  },
  mascot: { width: MASCOT_SIZE, height: MASCOT_SIZE, borderRadius: radius.lg },
  coachText: { flex: 1, gap: spacing.xxs },
  coachEyebrow: { ...overline, fontFamily: fonts.black, color: colors.accentInk },
  coachTitle: { fontFamily: fonts.title, fontSize: font.body, color: colors.text },
  coachDetail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
