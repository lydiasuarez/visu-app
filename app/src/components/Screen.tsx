import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { buttonHeight, colors, font, fonts, solidShadow, spacing, touchMin } from '@/theme';

import { Icon, type IconName } from './Icon';

interface Props {
  title?: string;
  /** Acción del botón redondo de la izquierda. */
  onBack?: () => void;
  /** Etiqueta accesible del botón (por defecto "Atrás"). */
  backLabel?: string;
  /** Flecha para volver o aspa para salir/cancelar. */
  backIcon?: Extract<IconName, 'back' | 'close'>;
  /** Elemento opcional a la derecha de la cabecera. */
  right?: ReactNode;
  /** Si es false, el contenido no va dentro de un ScrollView. */
  scroll?: boolean;
  /** Pie fijo (botones principales). */
  footer?: ReactNode;
  children: ReactNode;
}

const BACK_SHADOW = 3;
const BACK_SHADOW_PRESSED = 1;

/** Contenedor común de pantalla: zona segura, cabecera propia y contenido. */
export function Screen({
  title,
  onBack,
  backLabel = 'Atrás',
  backIcon = 'back',
  right,
  scroll = true,
  footer,
  children,
}: Props) {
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
                accessibilityLabel={backLabel}
                style={({ pressed }) => [styles.back, pressed && styles.backPressed]}
              >
                <Icon name={backIcon} />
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
    minHeight: buttonHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    backgroundColor: colors.background,
  },
  side: { width: 96, justifyContent: 'center' },
  sideRight: { alignItems: 'flex-end' },
  back: {
    width: touchMin,
    height: touchMin,
    borderRadius: touchMin / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
    borderWidth: 2,
    borderColor: colors.border,
    ...solidShadow(BACK_SHADOW),
  },
  backPressed: {
    transform: [{ translateY: BACK_SHADOW - BACK_SHADOW_PRESSED }],
    ...solidShadow(BACK_SHADOW_PRESSED),
  },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: font.large,
    fontFamily: fonts.title,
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
