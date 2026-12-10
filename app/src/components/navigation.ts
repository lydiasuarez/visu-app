import { router, type Href } from 'expo-router';

/**
 * Vuelve atrás; si no hay historial (p. ej. la pantalla se abrió con un enlace
 * o tras recargar la página), va a `fallback` para no dejar el botón muerto.
 */
export function goBack(fallback: Href): void {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}
