import { useEffect, type ReactNode } from 'react';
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
  children: ReactNode;
}

/**
 * Hoja que sube desde abajo, sobre un velo. Se pone en `Screen overlay`, así
 * queda dentro de la pantalla (también en el marco de móvil de la web).
 * Se cierra tocando el velo o con Atrás en Android.
 */
export function BottomSheet({ label, onClose, children }: Props) {
  const insets = useSafeAreaInsets();
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [onClose]);

  return (
    <KeyboardAvoidingView
      style={styles.wrap}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Pressable
        style={styles.backdrop}
        onPress={onClose}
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
