import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { RegionPicker } from '@/components/RegionPicker';
import { Screen } from '@/components/Screen';
import { examItems, getCatalog } from '@/core';
import { setRegion, useStudy } from '@/session/store';
import { colors, font, fonts, spacing } from '@/theme';

/** Inicio: elegir comunidad (si no hay) y empezar a estudiar. */
export default function HomeScreen() {
  const { regionId } = useStudy();
  const catalog = useMemo(() => getCatalog(), []);
  const region = catalog.regions.find((r) => r.id === regionId);

  if (!region) {
    return (
      <Screen>
        <Text style={styles.appTitle}>VISU Oposiciones</Text>
        <Text style={styles.lead}>¿A qué comunidad te presentas?</Text>
        <RegionPicker
          availableIds={catalog.regions.map((r) => r.id)}
          onSelect={(id) => setRegion(id)}
        />
      </Screen>
    );
  }

  const total = examItems(catalog, { regionId: region.id }).length;

  return (
    <Screen footer={<Button label="Estudiar" onPress={() => router.push('/topics')} />}>
      <View style={styles.hero}>
        <Text style={styles.appTitle}>VISU Oposiciones</Text>
        <Text style={styles.lead}>Identifica cada especie por su nombre científico.</Text>
        <View style={styles.regionRow}>
          <Chip label={region.name} />
          <Chip
            label="Cambiar"
            accessibilityLabel="Cambiar comunidad"
            onPress={() => setRegion(null)}
          />
        </View>
        <Text style={styles.stats}>
          {total} {total === 1 ? 'especie' : 'especies'} de examen
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { paddingTop: spacing.xxl, gap: spacing.md },
  appTitle: { fontSize: font.hero, fontFamily: fonts.titleBold, color: colors.text, marginTop: spacing.lg },
  lead: { fontFamily: fonts.body, fontSize: font.large, color: colors.textMuted, marginBottom: spacing.sm },
  regionRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center' },
  stats: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
});
