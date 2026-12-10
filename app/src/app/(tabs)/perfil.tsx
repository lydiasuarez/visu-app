import { StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { colors, font, fonts } from '@/theme';

/** Pestaña Perfil (en construcción). */
export default function ProfileScreen() {
  return (
    <Screen title="Perfil" inTabs>
      <Text style={styles.text}>Muy pronto.</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
});
