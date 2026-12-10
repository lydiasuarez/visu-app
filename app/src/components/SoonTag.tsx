import { StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, spacing } from '@/theme';

import { Icon } from './Icon';

/**
 * Etiqueta "Próximamente" para lo que aún no existe. Con reloj y no con
 * candado: no es contenido de pago, es que todavía no está hecho.
 */
export function SoonTag() {
  return (
    <View style={styles.row}>
      <Icon name="clock" size={16} color={colors.textMuted} />
      <Text style={styles.text}>Próximamente</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  text: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
