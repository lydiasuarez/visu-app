import { useEffect, useEffectEvent, type ReactNode } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, radius, spacing } from '@/theme';

interface Props {
  /** Nombre del diálogo para el lector de pantalla. */
  label: string;
  onClose: () => void;
  /** false mientras no se puede cerrar (p. ej. enviando): el velo y Atrás no hacen nada. */
  closable?: boolean;
  children: ReactNode;
}

/**
 * Hoja que sube desde abajo, sobre un velo. Se pone en `Screen overlay`, así
 * queda dentro de la pantalla (también en el marco de móvil de la web).
 * Se cierra tocando el velo, con Atrás en Android o con Escape en la web; la
 * pantalla de debajo queda oculta para el lector de pantalla (ver Screen).
 */
export function BottomSheet({ label, onClose, closable = true, children }: Props) {
  const insets = useSafeAreaInsets();
  // Una sola suscripción mientras está abierta (así ninguna otra se pone delante).
  const close = useEffectEvent(() => {
    if (closable) onClose();
  });
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      close();
      return true;
    });
    // En la web, Escape también cierra.
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    if (Platform.OS === 'web') document.addEventListener('keydown', onKey);
    return () => {
      sub.remove();
      if (Platform.OS === 'web') document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <KeyboardAvoidingView
      style={styles.wrap}
      // Android ya no encoge la ventana con el teclado (pantalla completa): hay que hacerlo aquí.
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      aria-modal
    >
      <Pressable
        style={styles.backdrop}
        onPress={closable ? onClose : undefined}
        accessibilityRole="button"
        accessibilityLabel="Cerrar"
      />
      <View role="dialog" aria-modal aria-label={label} style={styles.sheet}>
        <View style={styles.handle} aria-hidden />
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.content, { paddingBottom: spacing.lg + insets.bottom }]}
          keyboardShouldPersistTaps="handled"
        >
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const HANDLE_WIDTH = 44;

const styles = StyleSheet.create({
  wrap: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', zIndex: 10 },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: colors.scrim },
  sheet: {
    maxHeight: '90%',
    paddingTop: spacing.sm,
    borderTopLeftRadius: radius.xxl,
    borderTopRightRadius: radius.xxl,
    backgroundColor: colors.background,
  },
  handle: {
    alignSelf: 'center',
    width: HANDLE_WIDTH,
    height: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: colors.border,
    marginBottom: spacing.sm,
  },
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: spacing.lg, gap: spacing.md },
});
