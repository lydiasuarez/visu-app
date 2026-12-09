import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { colors, spacing } from '@/theme';

import { Chip } from './Chip';
import { photoSource } from './imageSource';

interface Props {
  imageId: string;
  height: number;
  regions: string[];
}

/** Foto grande sobre fondo oscuro, con las regiones encima. */
export function QuizPhoto({ imageId, height, regions }: Props) {
  return (
    <View style={[styles.box, { height }]}>
      <Image
        source={photoSource(imageId)}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        transition={150}
        accessibilityLabel="Foto de la especie a identificar"
      />
      <View style={styles.badges}>
        {regions.map((name) => (
          <Chip key={name} label={name} tone="dark" />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { width: '100%', backgroundColor: colors.photoBackground },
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
