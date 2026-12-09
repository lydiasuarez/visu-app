import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, font, spacing, touchMin } from '@/theme';

interface Props {
  title?: string;
  /** Texto y acción del botón de la izquierda (p. ej. "‹ Atrás"). */
  backLabel?: string;
  onBack?: () => void;
  /** Elemento opcional a la derecha de la cabecera. */
  right?: ReactNode;
  /** Si es false, el contenido no va dentro de un ScrollView. */
  scroll?: boolean;
  /** Pie fijo (botones principales). */
  footer?: ReactNode;
  children: ReactNode;
}

/** Contenedor común de pantalla: zona segura, cabecera propia y contenido. */
export function Screen({ title, backLabel, onBack, right, scroll = true, footer, children }: Props) {
  const hasHeader = Boolean(title || onBack || right);
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
      {hasHeader && (
        <View style={styles.header}>
          <View style={styles.side}>
            {onBack && (
              <Pressable
                onPress={onBack}
                accessibilityRole="button"
                hitSlop={8}
                style={({ pressed }) => [styles.back, pressed && styles.pressed]}
              >
                <Text style={styles.backText}>{backLabel ?? '‹ Atrás'}</Text>
              </Pressable>
            )}
          </View>
          <Text style={styles.title} numberOfLines={1} accessibilityRole="header">
            {title}
          </Text>
          <View style={[styles.side, styles.sideRight]}>{right}</View>
        </View>
      )}
      {scroll ? (
        <ScrollView style={styles.flex} contentContainerStyle={styles.content}>
          {children}
        </ScrollView>
      ) : (
        <View style={styles.flex}>{children}</View>
      )}
      {footer && <View style={styles.footer}>{footer}</View>}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  header: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
    backgroundColor: colors.surface,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  side: { width: 96, justifyContent: 'center' },
  sideRight: { alignItems: 'flex-end' },
  back: { minHeight: touchMin, justifyContent: 'center', paddingHorizontal: spacing.sm },
  backText: { fontSize: font.body, color: colors.primary, fontWeight: '600' },
  pressed: { opacity: 0.6 },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: font.large,
    fontWeight: '700',
    color: colors.text,
  },
  content: { padding: spacing.lg, gap: spacing.md },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
