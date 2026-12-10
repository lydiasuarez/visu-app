import { Image } from 'expo-image';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { border, colors, radius, solidShadow, spacing } from '@/theme';

import { Chip } from './Chip';
import { photoSource } from './imageSource';

interface Props {
  imageId: string;
  regions: string[];
}

/** Alto fijo: 30 % de la pantalla, como mucho 340 px. */
const HEIGHT_RATIO = 0.3;
const MAX_HEIGHT = 340;
const BLUR = 24;

/**
 * Foto de la pregunta en una tarjeta de tamaño fijo (igual en todas las
 * preguntas, para que nada salte al pasar a la siguiente). La foto se ve entera
 * (`contain`: recortarla podría ocultar el rasgo que identifica la especie) y el
 * hueco que sobra se rellena con la misma foto desenfocada, sin bandas negras.
 */
export function QuizPhoto({ imageId, regions }: Props) {
  const { height } = useWindowDimensions();
  const photoHeight = Math.round(Math.min(height * HEIGHT_RATIO, MAX_HEIGHT));
  const source = photoSource(imageId);
  return (
    // La sombra va en un contenedor aparte: `overflow: hidden` la recortaría.
    <View style={[styles.card, { height: photoHeight }]}>
      <View style={styles.box}>
        <Image
          source={source}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          blurRadius={BLUR}
          accessible={false}
        />
        <Image
          source={source}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          transition={150}
          accessibilityLabel="Foto de la especie a identificar"
        />
        <View style={styles.badges}>
          {regions.map((name) => (
            <Chip key={name} label={name} />
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { width: '100%', borderRadius: radius.xxl, ...solidShadow(6) },
  box: {
    flex: 1,
    borderRadius: radius.xxl,
    borderWidth: border.thick,
    borderColor: colors.surface,
    overflow: 'hidden',
    backgroundColor: colors.photoBackground,
  },
  badges: {
    position: 'absolute',
    top: spacing.md,
    left: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    pointerEvents: 'none',
  },
});
