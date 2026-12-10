import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { Screen } from '@/components/Screen';
import { examItems, getCatalog } from '@/core';
import { useStudy } from '@/session/store';
import { colors, font, fonts, overline, spacing } from '@/theme';

/** Pestaña Inicio. */
export default function HomeScreen() {
  const { regionIds } = useStudy();
  const catalog = useMemo(() => getCatalog(), []);
  const regions = catalog.regions.filter((r) => regionIds.includes(r.id));
  const total = examItems(catalog, { regionIds }).length;

  return (
    <Screen inTabs footer={<Button label="Estudiar" onPress={() => router.push('/practicar')} />}>
      <View style={styles.hero}>
        <Text style={styles.appTitle}>VISU Oposiciones</Text>
        <Text style={styles.lead}>Identifica cada especie por su nombre científico.</Text>
        {/* Las comunidades son información (chips); cambiarlas es una acción (botón). */}
        <View style={styles.regions}>
          <Text style={styles.caption}>Te presentas a</Text>
          <View style={styles.regionRow}>
            {regions.map((r) => (
              <Chip key={r.id} label={r.name} />
            ))}
          </View>
        </View>
        <Text style={styles.stats}>
          {total} {total === 1 ? 'especie' : 'especies'} de examen
        </Text>
        <View style={styles.change}>
          <Button
            label={regions.length > 1 ? 'Cambiar comunidades' : 'Cambiar comunidad'}
            variant="text"
            onPress={() => router.push('/comunidades')}
          />
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { paddingTop: spacing.xxl, gap: spacing.md },
  appTitle: {
    fontSize: font.hero,
    fontFamily: fonts.titleBold,
    color: colors.text,
    marginTop: spacing.lg,
  },
  lead: { fontFamily: fonts.body, fontSize: font.large, color: colors.textMuted },
  regions: { gap: spacing.xs },
  caption: overline,
  regionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stats: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
  // Alineado con el texto: el botón de texto trae su propio margen interior.
  change: { alignSelf: 'flex-start', marginLeft: -spacing.lg },
});
