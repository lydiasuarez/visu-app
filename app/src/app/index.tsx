import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { RegionPicker } from '@/components/RegionPicker';
import { Screen } from '@/components/Screen';
import { examItems, getCatalog, toggleRegion, type Catalog } from '@/core';
import { setRegions, useStudy } from '@/session/store';
import { colors, font, fonts, spacing } from '@/theme';

/** Inicio: elegir comunidades (una o varias) y empezar a estudiar. */
export default function HomeScreen() {
  const { regionIds } = useStudy();
  const catalog = useMemo(() => getCatalog(), []);
  const [editing, setEditing] = useState(false);

  if (regionIds.length === 0 || editing) {
    return (
      <RegionStep
        catalog={catalog}
        initial={regionIds}
        onDone={(ids) => {
          setRegions(ids);
          setEditing(false);
        }}
        // Al cambiar (ya había comunidades) se puede cancelar sin tocar nada.
        onCancel={regionIds.length > 0 ? () => setEditing(false) : undefined}
      />
    );
  }

  const regions = catalog.regions.filter((r) => regionIds.includes(r.id));
  const total = examItems(catalog, { regionIds }).length;

  return (
    <Screen footer={<Button label="Estudiar" onPress={() => router.push('/topics')} />}>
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
            onPress={() => setEditing(true)}
          />
        </View>
      </View>
    </Screen>
  );
}

const QUESTION = '¿A qué comunidades te presentas?';

/** Paso de elegir comunidades: se marcan una o varias y se pulsa "Continuar". */
function RegionStep(props: {
  catalog: Catalog;
  initial: string[];
  onDone: (ids: string[]) => void;
  onCancel?: () => void;
}) {
  const { catalog, onCancel } = props;
  const [selected, setSelected] = useState(props.initial);
  const toggle = (id: string) => setSelected((ids) => toggleRegion(catalog, ids, id));

  // El botón atrás de Android cancela el cambio en vez de salir de la app.
  useEffect(() => {
    if (!onCancel) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onCancel();
      return true;
    });
    return () => sub.remove();
  }, [onCancel]);

  return (
    <Screen
      onBack={onCancel}
      backIcon="close"
      backLabel="Cancelar"
      footer={
        <Button
          label="Continuar"
          onPress={() => props.onDone(selected)}
          disabled={selected.length === 0}
        />
      }
    >
      <Text style={styles.appTitle}>VISU Oposiciones</Text>
      <Text style={styles.lead}>{QUESTION}</Text>
      <Text style={styles.hint}>Marca al menos una. Puedes elegir varias.</Text>
      <RegionPicker
        label={QUESTION}
        availableIds={catalog.regions.map((r) => r.id)}
        selectedIds={selected}
        onToggle={toggle}
      />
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
  hint: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  regions: { gap: spacing.xs },
  caption: {
    fontFamily: fonts.bodyBold,
    fontSize: font.small,
    color: colors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  regionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  stats: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
  // Alineado con el texto: el botón de texto trae su propio margen interior.
  change: { alignSelf: 'flex-start', marginLeft: -spacing.lg },
});
