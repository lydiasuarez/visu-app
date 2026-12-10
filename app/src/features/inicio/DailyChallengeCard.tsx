import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { photoSource } from '@/components/imageSource';
import {
  border,
  colors,
  font,
  fonts,
  overline,
  pressedShadow,
  radius,
  solidShadow,
  spacing,
  tilt,
} from '@/theme';

const CHALLENGE_HEIGHT = 300;
const CHALLENGE_BLUR = 18;
const CHALLENGE_SHADOW = 7;
const MYSTERY = 64;

interface Props {
  /** Foto de la especie del día (se muestra desenfocada: es la sorpresa). */
  imageId: string;
  onPress: () => void;
}

/** Tarjeta del reto del día: foto oculta y botón para empezar. */
export function DailyChallengeCard({ imageId, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Reto del día: una imagen oculta. ¿Qué especie será? Empezar reto"
      style={({ pressed }) => [styles.challenge, pressed && styles.challengePressed]}
    >
      <View style={styles.challengeBox}>
        <Image
          source={photoSource(imageId)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={CHALLENGE_BLUR}
          accessible={false}
        />
        <View style={styles.challengeShade} />
        {/* Más oscuro abajo, detrás del texto pequeño: se lee aunque la foto sea clara. */}
        <LinearGradient
          colors={['transparent', colors.scrimStrong]}
          locations={[0, 0.5]}
          style={styles.textShade}
          pointerEvents="none"
        />
        <View style={styles.tag}>
          <Icon name="spark" size={14} color={colors.accentInk} />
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
  );
}

const styles = StyleSheet.create({
  challenge: { borderRadius: radius.xxl, ...solidShadow(CHALLENGE_SHADOW) },
  challengePressed: pressedShadow(CHALLENGE_SHADOW, 2),
  challengeBox: {
    height: CHALLENGE_HEIGHT,
    borderRadius: radius.xxl,
    borderWidth: border.thick,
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
  // Como en el diseño: empieza al 25 % de la altura y llega a su tono a media tarjeta.
  textShade: { position: 'absolute', left: 0, right: 0, bottom: 0, top: '25%' },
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
    backgroundColor: colors.accentSoft,
  },
  tagText: { ...overline, fontFamily: fonts.black, color: colors.accentInk },
  mystery: {
    position: 'absolute',
    top: '36%',
    left: '50%',
    marginTop: -MYSTERY / 2,
    marginLeft: -MYSTERY / 2,
    width: MYSTERY,
    height: MYSTERY,
    borderRadius: radius.xl,
    transform: [{ rotate: tilt }],
    backgroundColor: colors.scrimStrong,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: border.thick,
    borderColor: colors.primaryText,
  },
  mysteryText: { fontFamily: fonts.titleBold, fontSize: font.hero, color: colors.primaryText },
  challengeText: {
    position: 'absolute',
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.lg,
    gap: spacing.xxs,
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
