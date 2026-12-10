import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { photoSource } from '@/components/imageSource';
import { RoundIconButton } from '@/components/RoundIconButton';
import { border, colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

interface Props {
  imageIds: readonly string[];
  /** Nombre de la especie, para la descripción accesible de cada foto. */
  name: string;
  /** Etiquetas sobre la foto (comunidades). */
  chips?: readonly string[];
  /** Avisa de la foto que se ve (p. ej. para reportar justo esa). */
  onChange?: (imageId: string) => void;
}

const HEIGHT = 290;
const BLUR = 24;
const DOT = 6;

/**
 * Foto grande de la ficha con flechas para pasar de una a otra. Como en la
 * pregunta, la foto se ve entera y el hueco se rellena con ella desenfocada.
 */
export function PhotoCarousel({ imageIds, name, chips = [], onChange }: Props) {
  const [index, setIndex] = useState(0);
  const total = imageIds.length;
  if (total === 0) return null;
  const source = photoSource(imageIds[index]);
  const go = (step: number) => {
    const next = (index + step + total) % total;
    setIndex(next);
    onChange?.(imageIds[next]);
  };

  return (
    // La sombra va fuera: `overflow: hidden` la recortaría.
    <View style={styles.card}>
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
          accessibilityLabel={`${name}, foto ${index + 1} de ${total}`}
        />
        {chips.length > 0 && (
          <View style={styles.chips}>
            {chips.map((c) => (
              <Chip key={c} label={c} />
            ))}
          </View>
        )}
        {total > 1 && (
          <>
            <View style={[styles.arrow, styles.left]}>
              <RoundIconButton icon="back" label="Foto anterior" onPress={() => go(-1)} />
            </View>
            <View style={[styles.arrow, styles.right]}>
              <RoundIconButton icon="arrow" label="Foto siguiente" onPress={() => go(1)} />
            </View>
            <View style={styles.dots}>
              {imageIds.map((id, i) => (
                <View key={id} style={[styles.dot, i === index && styles.dotOn]} />
              ))}
            </View>
            {/* Ya lo dice la descripción de la foto: el lector de pantalla no lo repite. */}
            <Text style={styles.count} aria-hidden accessibilityElementsHidden>
              Foto {index + 1} de {total}
            </Text>
          </>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { height: HEIGHT, borderRadius: radius.xxl, ...solidShadow(6) },
  box: {
    flex: 1,
    borderRadius: radius.xxl,
    borderWidth: border.thick,
    borderColor: colors.surface,
    overflow: 'hidden',
    backgroundColor: colors.photoBackground,
  },
  chips: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    flexDirection: 'row',
    gap: spacing.xs,
    pointerEvents: 'none',
  },
  arrow: { position: 'absolute', top: '50%', marginTop: -touchMin / 2 },
  left: { left: spacing.md },
  right: { right: spacing.md },
  dots: {
    position: 'absolute',
    bottom: spacing.md + spacing.xs,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.xs,
    pointerEvents: 'none',
  },
  dot: {
    width: DOT,
    height: DOT,
    borderRadius: DOT / 2,
    backgroundColor: colors.surface,
    opacity: 0.6,
  },
  dotOn: { width: DOT * 3, opacity: 1 },
  count: {
    position: 'absolute',
    right: spacing.md,
    bottom: spacing.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    overflow: 'hidden',
    backgroundColor: colors.scrimStrong,
    color: colors.primaryText,
    fontFamily: fonts.bodyBold,
    fontSize: font.small,
  },
});
