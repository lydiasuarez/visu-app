import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { buttonHeight, colors, font, fonts, spacing } from '@/theme';

import { heading } from './heading';
import type { IconName } from './Icon';
import { RoundIconButton } from './RoundIconButton';

interface Props {
  title?: string;
  /** Contenido propio en el centro de la cabecera, en lugar del título (p. ej. progreso). */
  center?: ReactNode;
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
  /** Dentro de las pestañas: la barra de abajo ya deja el margen inferior. */
  inTabs?: boolean;
  /** Pie fijo (botones principales). */
  footer?: ReactNode;
  /**
   * Cómo se reparte el contenido si es más corto que la pantalla: arriba
   * (listas largas), centrado (resultados, avisos) o repartido entre los grupos
   * de arriba y de abajo (pantallas de pocas tarjetas). Así no queda todo pegado arriba.
   */
  align?: 'start' | 'center' | 'between';
  /** Capa por encima de todo (hoja inferior, aviso): ocupa la pantalla entera. */
  overlay?: ReactNode;
  children: ReactNode;
}

/** Contenedor común de pantalla: zona segura, cabecera propia y contenido. */
export function Screen({
  title,
  center,
  onBack,
  backLabel = 'Atrás',
  backIcon = 'back',
  right,
  scroll = true,
  inTabs = false,
  footer,
  overlay,
  align = 'start',
  children,
}: Props) {
  const hasHeader = Boolean(title || center || onBack || right);
  // Con título, los lados miden lo mismo para que quede centrado; con contenido
  // propio, los lados se ajustan y el centro ocupa el resto.
  const side = center ? styles.sideFit : styles.side;
  return (
    <SafeAreaView
      style={styles.safe}
      edges={inTabs ? ['top', 'left', 'right'] : ['top', 'bottom', 'left', 'right']}
    >
      {/* Con una capa encima (hoja, diálogo), lo de debajo no existe para el
          lector de pantalla ni para el teclado. */}
      <View style={styles.flex} {...hiddenBehind(Boolean(overlay))}>
        {hasHeader && (
          <View style={styles.header}>
            <View style={side}>
              {onBack && <RoundIconButton icon={backIcon} label={backLabel} onPress={onBack} />}
            </View>
            {center ? (
              <View style={styles.center}>{center}</View>
            ) : title ? (
              <Text style={styles.title} numberOfLines={1} {...heading(1)}>
                {title}
              </Text>
            ) : (
              <View style={styles.center} />
            )}
            <View style={[side, styles.sideRight]}>{right}</View>
          </View>
        )}
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.content, align !== 'start' && ALIGN[align]]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={styles.flex}>{children}</View>
        )}
        {footer && <View style={styles.footer}>{footer}</View>}
      </View>
      {overlay}
    </SafeAreaView>
  );
}

/** Oculta la pantalla de debajo mientras hay una capa encima (iOS, Android y web). */
function hiddenBehind(hidden: boolean) {
  if (!hidden) return {};
  return {
    'aria-hidden': true,
    importantForAccessibility: 'no-hide-descendants' as const,
    // En la web, además, el teclado no puede llegar a lo de debajo.
    ...(Platform.OS === 'web' ? { inert: true } : {}),
  };
}

const ALIGN = {
  center: { justifyContent: 'center' },
  between: { justifyContent: 'space-between' },
} as const;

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
  sideFit: { justifyContent: 'center' },
  sideRight: { alignItems: 'flex-end' },
  center: { flex: 1, paddingHorizontal: spacing.md, justifyContent: 'center' },
  title: {
    flex: 1,
    textAlign: 'center',
    fontSize: font.large,
    fontFamily: fonts.title,
    color: colors.text,
  },
  // flexGrow: el contenido corto puede repartirse por toda la altura (ver `align`).
  content: { flexGrow: 1, padding: spacing.lg, gap: spacing.md },
  footer: {
    padding: spacing.lg,
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
