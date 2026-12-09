import type { ReactNode } from 'react';
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native';

import { colors } from '@/theme';

/** Ancho máximo del "móvil" cuando la app se ve en un navegador de escritorio. */
const FRAME_WIDTH = 430;

/**
 * En la web con pantallas anchas centra la app en una columna con aspecto de
 * teléfono. En iOS/Android (y en navegadores estrechos) ocupa toda la pantalla.
 */
export function PhoneFrame({ children }: { children: ReactNode }) {
  const { width } = useWindowDimensions();
  const framed = Platform.OS === 'web' && width > FRAME_WIDTH + 40;

  if (!framed) {
    return <View style={styles.full}>{children}</View>;
  }
  return (
    <View style={styles.outside}>
      <View style={styles.phone}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  full: { flex: 1, backgroundColor: colors.background },
  outside: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: colors.outside,
  },
  phone: {
    flex: 1,
    width: '100%',
    maxWidth: FRAME_WIDTH,
    overflow: 'hidden',
    backgroundColor: colors.background,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    boxShadow: '0 0 32px rgba(20, 32, 43, 0.18)',
  },
});
