import { router } from 'expo-router';
import { StyleSheet, Text } from 'react-native';

import { colors, font, fonts } from '@/theme';

import { Button } from './Button';
import { Screen } from './Screen';

interface Props {
  title: string;
  message: string;
}

/** Pantalla de test o resultados sin sesión (p. ej. tras recargar la página). */
export function NoSession({ title, message }: Props) {
  return (
    <Screen title={title}>
      <Text style={styles.message}>{message}</Text>
      <Button label="Ir a inicio" onPress={() => router.replace('/')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  message: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
});
