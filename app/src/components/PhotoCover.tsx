import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, Text, View } from 'react-native';

import { border, colors, font, fonts, overline, radius, solidShadow, spacing } from '@/theme';

import { heading } from './heading';
import { photoSource } from './imageSource';

interface Props {
  /** Sin foto se ve solo el fondo oscuro (el texto sigue leyéndose). */
  imageId?: string;
  eyebrow: string;
  title: string;
  /** Nombre científico: en cursiva. */
  italicTitle?: boolean;
  detail?: string;
  height?: number;
}

/** Foto de portada con degradado y texto blanco abajo (portada de bloque, especie revelada…). */
export function PhotoCover({ imageId, eyebrow, title, italicTitle, detail, height = 200 }: Props) {
  return (
    <View style={[styles.cover, { height }]}>
      {imageId && (
        <Image
          source={photoSource(imageId)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          accessible={false}
        />
      )}
      <LinearGradient
        colors={['transparent', colors.scrimStrong, colors.photoBackground]}
        locations={[0.3, 0.7, 1]}
        style={StyleSheet.absoluteFill}
      />
      <View style={styles.text}>
        <Text style={styles.eyebrow}>{eyebrow}</Text>
        <Text style={[styles.title, italicTitle && styles.italic]} {...heading(2)}>
          {title}
        </Text>
        {detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cover: {
    borderRadius: radius.xxl,
    borderWidth: border.thick,
    borderColor: colors.surface,
    overflow: 'hidden',
    backgroundColor: colors.photoBackground,
    ...solidShadow(6),
  },
  text: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
  eyebrow: { ...overline, color: colors.primaryText },
  title: { fontFamily: fonts.titleBold, fontSize: font.heading, color: colors.primaryText },
  italic: { fontFamily: fonts.italic },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.primaryText },
});
