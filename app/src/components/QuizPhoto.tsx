import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors, radius, solidShadow, spacing } from '@/theme';

import { Chip } from './Chip';
import { photoSource } from './imageSource';

interface Props {
  imageId: string;
  regions: string[];
}

/** Proporción mientras carga la foto. */
const DEFAULT_ASPECT = 4 / 3;
/** La foto ocupa como mucho el 40 % del alto de pantalla y 400 px. */
const MAX_HEIGHT_RATIO = 0.4;
const MAX_HEIGHT = 400;

/**
 * Foto de la pregunta en una tarjeta redondeada. Se muestra entera (`contain`)
 * sobre fondo oscuro: recortarla podría ocultar el rasgo que identifica la especie.
 */
export function QuizPhoto({ imageId, regions }: Props) {
  const { height } = useWindowDimensions();
  const maxHeight = Math.round(Math.min(height * MAX_HEIGHT_RATIO, MAX_HEIGHT));
  const [aspect, setAspect] = useState(DEFAULT_ASPECT);
  return (
    // La sombra va en un contenedor aparte: `overflow: hidden` la recortaría.
    // Ancho máximo = alto máximo × proporción: así las fotos verticales dan una
    // tarjeta estrecha y centrada en vez de bandas a los lados.
    <View style={[styles.card, { aspectRatio: aspect, maxHeight, maxWidth: maxHeight * aspect }]}>
      <View style={styles.box}>
        <Image
          source={photoSource(imageId)}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          transition={150}
          onLoad={({ source }) => {
            if (source.width > 0 && source.height > 0) setAspect(source.width / source.height);
          }}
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
  card: { width: '100%', alignSelf: 'center', borderRadius: radius.xxl, ...solidShadow(6) },
  box: {
    flex: 1,
    borderRadius: radius.xxl,
    borderWidth: 3,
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
