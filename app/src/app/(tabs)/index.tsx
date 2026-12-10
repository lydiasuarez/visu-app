import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { NavRow } from '@/components/NavRow';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { photoSource } from '@/components/imageSource';
import { examItems, getCatalog } from '@/core';
import { dailyItem } from '@/core/daily';
import { startDaily, useStudy } from '@/session/store';
import { colors, font, fonts, overline, radius, solidShadow, spacing } from '@/theme';

const MASCOT = require('../../../assets/icon.png');
const MASCOT_SIZE = 72;
const CHALLENGE_HEIGHT = 300;
const CHALLENGE_BLUR = 18;
const MYSTERY = 64;

/** Pestaña Inicio: el reto visual del día y accesos para seguir aprendiendo (como en el diseño). */
export default function HomeScreen() {
  const { regionIds } = useStudy();
  const catalog = useMemo(() => getCatalog(), []);
  const regions = catalog.regions.filter((r) => regionIds.includes(r.id));
  const items = examItems(catalog, { regionIds });
  const daily = dailyItem(items, new Date());

  const playDaily = () => {
    if (daily && startDaily(daily.id)) router.push('/quiz');
  };

  return (
    <Screen inTabs>
      <View style={styles.welcome}>
        <Text style={styles.hello}>¡Hola!</Text>
        <Text style={styles.title} accessibilityRole="header">
          El reto visual de hoy
        </Text>
      </View>

      {/* Las comunidades son información (chips); cambiarlas es una acción aparte. */}
      <View style={styles.regionRow}>
        {regions.map((r) => (
          <Chip key={r.id} label={r.name} />
        ))}
        <Text style={styles.count}>{items.length} especies de examen</Text>
      </View>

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

      {daily && (
        <Pressable
          onPress={playDaily}
          accessibilityRole="button"
          accessibilityLabel="Reto del día: una imagen oculta. ¿Qué especie será? Empezar reto"
          style={({ pressed }) => [styles.challenge, pressed && styles.challengePressed]}
        >
          <View style={styles.challengeBox}>
            <Image
              source={photoSource(daily.image_ids[0])}
              style={StyleSheet.absoluteFill}
              contentFit="cover"
              blurRadius={CHALLENGE_BLUR}
              accessible={false}
            />
            <View style={styles.challengeShade} />
            <View style={styles.tag}>
              <Icon name="spark" size={14} color={colors.primaryInk} />
              <Text style={styles.tagText}>Reto del día</Text>
            </View>
            <View style={styles.mystery}>
              <Text style={styles.mysteryText}>?</Text>
            </View>
            <View style={styles.challengeText}>
              <Text style={styles.challengeEyebrow}>Una imagen oculta</Text>
              <Text style={styles.challengeTitle}>¿Qué especie será?</Text>
              <Text style={styles.challengeDetail}>Descúbrela y pon a prueba tu memoria</Text>
              <View style={styles.cta}>
                <Text style={styles.ctaText}>Empezar reto</Text>
                <Icon name="arrow" size={16} color={colors.primaryInk} />
              </View>
            </View>
          </View>
        </Pressable>
      )}

      <SectionHead
        title="Sigue aprendiendo"
        right={<Button label="Explorar" variant="link" onPress={() => router.push('/recursos')} />}
      />
      <NavRow
        icon="paw"
        title="Elige qué practicar"
        detail="Un bloque o un tema del temario"
        onPress={() => router.push('/temas')}
      />
      <NavRow
        icon="target"
        tone="warm"
        title={regions.length > 1 ? 'Cambiar comunidades' : 'Cambiar comunidad'}
        detail={regions.map((r) => r.name).join(', ')}
        onPress={() => router.push('/comunidades')}
      />
    </Screen>
  );
}

const CHALLENGE_SHADOW = 7;

const styles = StyleSheet.create({
  welcome: { gap: spacing.xs, marginTop: spacing.sm },
  hello: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
  title: { fontFamily: fonts.titleBold, fontSize: font.hero, color: colors.text },
  regionRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  count: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  coach: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.accentSoft,
    ...solidShadow(4, colors.accent),
  },
  mascot: { width: MASCOT_SIZE, height: MASCOT_SIZE, borderRadius: radius.lg },
  coachText: { flex: 1, gap: 2 },
  coachEyebrow: { ...overline, fontFamily: fonts.black, color: colors.accentInk },
  coachTitle: { fontFamily: fonts.title, fontSize: font.body, color: colors.text },
  coachDetail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  challenge: { borderRadius: radius.xxl, ...solidShadow(CHALLENGE_SHADOW) },
  challengePressed: {
    transform: [{ translateY: CHALLENGE_SHADOW - 2 }],
    ...solidShadow(2),
  },
  challengeBox: {
    height: CHALLENGE_HEIGHT,
    borderRadius: radius.xxl,
    borderWidth: 3,
    borderColor: colors.surface,
    overflow: 'hidden',
    backgroundColor: colors.photoBackground,
  },
  challengeShade: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: colors.scrim,
  },
  tag: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  tagText: { ...overline, fontFamily: fonts.black, color: colors.primaryInk },
  mystery: {
    position: 'absolute',
    top: spacing.xxl * 2,
    alignSelf: 'center',
    width: MYSTERY,
    height: MYSTERY,
    borderRadius: MYSTERY / 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.primaryText,
  },
  mysteryText: { fontFamily: fonts.titleBold, fontSize: font.hero, color: colors.primaryText },
  challengeText: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    gap: 2,
  },
  challengeEyebrow: { ...overline, color: colors.primaryText },
  challengeTitle: { fontFamily: fonts.titleBold, fontSize: font.title, color: colors.primaryText },
  challengeDetail: { fontFamily: fonts.body, fontSize: font.small, color: colors.primaryText },
  cta: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
  },
  ctaText: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.primaryInk },
});
