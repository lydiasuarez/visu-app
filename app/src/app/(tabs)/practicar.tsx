import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { showMessage } from '@/components/dialogs';
import { Icon } from '@/components/Icon';
import { NavRow } from '@/components/NavRow';
import { PageIntro } from '@/components/PageIntro';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { startSession, useStudy } from '@/session/store';
import { colors, font, fonts, overline, radius, solidShadow, spacing } from '@/theme';

const QUICK_SIZE = 10;
const FEATURE_ICON = 52;

/** Pestaña Practicar: sesión a medida o modos rápidos (como en el diseño). */
export default function PracticeScreen() {
  const { regionIds } = useStudy();

  const quickChallenge = () => {
    const created = startSession({ regionIds, level: 1, feedback: 'immediate', size: QUICK_SIZE });
    if (created === 0) showMessage('No hay preguntas', 'Todavía no hay especies de examen.');
    else router.push('/quiz');
  };

  return (
    <Screen title="Practicar" inTabs>
      <PageIntro
        eyebrow="Ponte a prueba"
        title="¿Cómo quieres practicar?"
        text="Crea una sesión a tu medida o lánzate con un reto rápido."
      />

      <Pressable
        onPress={() => router.push('/level')}
        accessibilityRole="button"
        accessibilityLabel="Práctica personalizada. Todo el temario: elige dificultad y número de preguntas"
        style={({ pressed }) => [styles.featured, pressed && styles.featuredPressed]}
      >
        <View style={styles.featuredIcon}>
          <Icon name="settings" size={26} color={colors.primaryText} />
        </View>
        <View style={styles.featuredText}>
          <Text style={styles.featuredEyebrow}>Sesión a tu medida</Text>
          <Text style={styles.featuredTitle}>Práctica personalizada</Text>
          <Text style={styles.featuredDetail}>
            Todo el temario: elige dificultad y número de preguntas
          </Text>
          <View style={styles.featuredCta}>
            <Text style={styles.featuredCtaText}>Configurar sesión</Text>
            <Icon name="arrow" size={16} color={colors.primaryInk} />
          </View>
        </View>
      </Pressable>

      <SectionHead title="Modos de práctica" right="Elige uno" />
      <NavRow
        icon="spark"
        tone="accent"
        title="Reto rápido"
        detail={`${QUICK_SIZE} preguntas mezcladas, nivel fácil`}
        onPress={quickChallenge}
      />
      <NavRow
        icon="paw"
        title="Por bloque"
        detail="Elige un bloque o un tema del temario"
        onPress={() => router.push('/temas')}
      />
    </Screen>
  );
}

const FEATURE_SHADOW = 6;

const styles = StyleSheet.create({
  featured: {
    flexDirection: 'row',
    gap: spacing.lg,
    padding: spacing.xl,
    marginTop: spacing.sm,
    borderRadius: radius.xxl,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primarySoft,
    ...solidShadow(FEATURE_SHADOW, colors.primaryBorder),
  },
  featuredPressed: {
    transform: [{ translateY: FEATURE_SHADOW - 2 }],
    ...solidShadow(2, colors.primaryBorder),
  },
  featuredIcon: {
    width: FEATURE_ICON,
    height: FEATURE_ICON,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    transform: [{ rotate: '-4deg' }],
    ...solidShadow(4, colors.primaryShadow),
  },
  featuredText: { flex: 1, gap: spacing.xs },
  featuredEyebrow: { ...overline, fontFamily: fonts.black, color: colors.primaryInk },
  featuredTitle: { fontFamily: fonts.titleBold, fontSize: font.title, color: colors.text },
  featuredDetail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  featuredCta: {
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
  featuredCtaText: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.primaryInk },
});
