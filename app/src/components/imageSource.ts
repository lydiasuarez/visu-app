import type { ImageProps } from 'expo-image';

import { getImageSource } from '@/core';

/**
 * core devuelve un ImageSourcePropType de React Native (puede ser un array
 * readonly); expo-image lo acepta igual en tiempo de ejecución, pero sus tipos
 * piden un array mutable. Este adaptador solo ajusta el tipo.
 */
export function photoSource(imageId: string): ImageProps['source'] {
  return getImageSource(imageId) as ImageProps['source'];
}
