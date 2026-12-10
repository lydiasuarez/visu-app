// Único punto de core que depende del empaquetado (Metro): catálogo e imágenes
// generados por scripts/sync-catalog.mjs. El resto de core es puro y testeable.
//
// Si session/store.ts descarga un catálogo más nuevo (docs/09-base-de-datos.md),
// lo cambia con replaceCatalog(). Las pantallas siguen llamando a getCatalog().
import type { ImageSourcePropType } from 'react-native';

import type { Catalog } from './types';
import { catalog, imageSources } from '../catalog/generated';

let current: Catalog = catalog;
/** Para las fotos que no van dentro de la app: ruta (file) → URL pública. */
let remoteImageUrl: ((file: string) => string | null) | null = null;

/** Catálogo en uso: el empaquetado o el último descargado. */
export function getCatalog(): Catalog {
  return current;
}

/** El catálogo que va dentro de la app (aunque se haya descargado otro). */
export function getBundledCatalog(): Catalog {
  return catalog;
}

/** ¿La foto va dentro de la app? (Si no, se descarga de la nube.) */
export function isBundledImage(imageId: string): boolean {
  return imageSources[imageId] !== undefined;
}

/** Cambia el catálogo en uso por uno descargado (ya comprobado con isUsableCatalog). */
export function replaceCatalog(next: Catalog, imageUrl: (file: string) => string | null): void {
  current = next;
  remoteImageUrl = imageUrl;
}

/** Fuente para <Image source=…> de una imagen del catálogo. */
export function getImageSource(imageId: string): ImageSourcePropType {
  const bundled = imageSources[imageId];
  if (bundled !== undefined) return bundled;
  // Foto nueva (publicada después de esta versión de la app): desde la nube.
  // expo-image la guarda en el móvil la primera vez que se ve.
  const image = current.images.find((m) => m.id === imageId);
  const uri = image && remoteImageUrl?.(image.file);
  if (!uri) throw new Error(`Imagen desconocida: ${imageId}`);
  return { uri };
}
