// Único punto de core que depende del empaquetado (Metro): catálogo e imágenes
// generados por scripts/sync-catalog.mjs. El resto de core es puro y testeable.
import type { ImageSourcePropType } from 'react-native';

import type { Catalog } from './types';
import { catalog, imageSources } from '../catalog/generated';

/** Catálogo empaquetado con la app. */
export function getCatalog(): Catalog {
  return catalog;
}

/** Fuente para <Image source=…> de una imagen del catálogo. */
export function getImageSource(imageId: string): ImageSourcePropType {
  const source = imageSources[imageId];
  if (source === undefined) throw new Error(`Imagen desconocida: ${imageId}`);
  return source;
}
