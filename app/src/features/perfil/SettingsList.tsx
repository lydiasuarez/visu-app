import type { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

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
}

/** Fila de ajustes: icono, título, valor y flecha (o "Próximamente" si aún no existe). */
export function SettingsRow({ icon, title, detail, onPress, last = false }: RowProps) {
  const soon = !onPress;
  return (
    <Pressable
      onPress={onPress}
      disabled={soon}
      accessibilityRole="button"
      accessibilityLabel={[title, soon ? 'Próximamente' : detail].filter(Boolean).join('. ')}
      style={({ pressed }) => [styles.row, !last && styles.separator, pressed && styles.pressed]}
    >
      <Icon name={icon} color={soon ? colors.disabled : colors.primaryInk} />
      <View style={styles.text}>
        {/* Desactivada: gris de control desactivado (WCAG lo exime del contraste). */}
        <Text style={[styles.title, soon && styles.titleSoon]}>{title}</Text>
        {!soon && detail ? <Text style={styles.detail}>{detail}</Text> : null}
      </View>
      {soon ? (
        <View style={styles.soon}>
          <Icon name="lock" size={16} color={colors.textMuted} />
          <Text style={styles.detail}>Próximamente</Text>
        </View>
      ) : (
        <Icon name="arrow" size={18} color={colors.textMuted} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  list: {
    borderRadius: radius.xl,
    borderWidth: 2,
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
  separator: { borderBottomWidth: 2, borderBottomColor: colors.border },
  pressed: { backgroundColor: colors.primarySoft },
  text: { flex: 1, gap: 2 },
  title: { fontFamily: fonts.bodyBold, fontSize: font.body, color: colors.text },
  titleSoon: { color: colors.disabled },
  detail: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  soon: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
