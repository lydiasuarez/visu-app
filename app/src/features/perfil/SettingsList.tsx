import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { SoonTag } from '@/components/SoonTag';
import { border, colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

/** Tarjeta que agrupa filas de ajustes, separadas por una línea. */
export function SettingsList({ children }: { children: ReactNode }) {
  return <View style={styles.list}>{children}</View>;
}

interface RowProps {
  icon: IconName;
  title: string;
  /** Valor actual o explicación breve bajo el título. */
  detail?: string;
  /** Sin acción: la fila se ve desactivada con "Próximamente". */
  onPress?: () => void;
  /** Última fila: sin línea separadora debajo. */
  last?: boolean;
  /** Acción que borra algo (en rojo de fallo). */
  danger?: boolean;
  /** Ocupada (p. ej. guardando antes de cerrar sesión): no se puede pulsar otra vez. */
  busy?: boolean;
}

/** Fila de ajustes: icono, título, valor y flecha (o "Próximamente" si aún no existe). */
export function SettingsRow({
  icon,
  title,
  detail,
  onPress,
  last = false,
  danger = false,
  busy = false,
}: RowProps) {
  const soon = !onPress;
  const ink = soon ? colors.disabled : danger ? colors.wrong : colors.primaryInk;
  return (
    <Pressable
      onPress={onPress}
      disabled={soon || busy}
      aria-busy={busy}
      accessibilityRole="button"
      accessibilityLabel={[title, soon ? 'Próximamente' : detail].filter(Boolean).join('. ')}
      style={({ pressed }) => [styles.row, !last && styles.separator, pressed && styles.pressed]}
    >
      <Icon name={icon} color={ink} />
      <View style={styles.text}>
        {/* Desactivada: gris de control desactivado (WCAG lo exime del contraste). */}
        <Text style={[styles.title, soon && styles.titleSoon, danger && styles.titleDanger]}>
          {title}
        </Text>
        {!soon && detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {soon ? <SoonTag /> : <Icon name="arrow" size={18} color={colors.textMuted} />}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    borderRadius: radius.xl,
    borderWidth: border.regular,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    overflow: 'hidden',
    ...solidShadow(5),
  },
  row: {
    minHeight: touchMin + spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
  },
  separator: { borderBottomWidth: border.regular, borderBottomColor: colors.border },
  pressed: { backgroundColor: colors.primarySoft },
  text: { flex: 1, gap: spacing.xxs },
  title: { fontFamily: fonts.bodyBold, fontSize: font.body, color: colors.text },
  titleSoon: { color: colors.disabled },
  titleDanger: { color: colors.wrong },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
