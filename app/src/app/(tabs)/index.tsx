import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { especies } from '@/components/format';
import { heading } from '@/components/heading';
import { NavRow } from '@/components/NavRow';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { dailyItem, examItems, findItem, getCatalog } from '@/core';
import { DailyChallengeCard } from '@/features/inicio/DailyChallengeCard';
import { StudyCoach } from '@/features/inicio/StudyCoach';
import { useToday } from '@/features/inicio/useToday';
import { reopenDaily, startDaily, useDailyDone, useStudy } from '@/session/store';
import { colors, font, fonts, spacing } from '@/theme';

/** Pestaña Inicio: el reto visual del día y accesos para seguir aprendiendo (como en el diseño). */
export default function HomeScreen() {
  const { regionIds } = useStudy();
  const catalog = getCatalog();
  const regions = catalog.regions.filter((r) => regionIds.includes(r.id));
  const items = examItems(catalog, { regionIds });
  // Se repinta al cambiar el día (medianoche o al volver a la app al día siguiente).
  const today = useToday();
  const daily = dailyItem(items, new Date(`${today}T12:00`));
  // Ya hecho hoy: la tarjeta enseña la especie y lleva directa al resultado.
  const done = useDailyDone(today);
  const doneItem = done ? findItem(catalog, done.question.itemId) : undefined;

  const playDaily = () => {
    if (reopenDaily()) return router.push('/results');
    // Si entretanto ha cambiado el día, el reto es el de ahora, no el que se veía.
    const current = dailyItem(items, new Date());
    if (current && startDaily(current.id)) router.push('/quiz');
  };

  return (
    <Screen inTabs>
      <View style={styles.welcome}>
        <Text style={styles.hello}>¡Hola!</Text>
        <Text style={styles.title} {...heading(1)}>
          El reto visual de hoy
        </Text>
      </View>

      {/* Las comunidades son información (chips); cambiarlas es una acción aparte. */}
      <View style={styles.regionRow}>
        {regions.map((r) => (
          <Chip key={r.id} label={r.name} />
        ))}
        <Text style={styles.count}>{especies(items.length)} de examen</Text>
      </View>

      <StudyCoach />

      {doneItem && done ? (
        <DailyChallengeCard
          imageId={done.question.imageId}
          solved={{ name: doneItem.answer.name, correct: done.correct }}
          onPress={playDaily}
        />
      ) : (
        daily && <DailyChallengeCard imageId={daily.image_ids[0]} onPress={playDaily} />
      )}

      <SectionHead
        title="Sigue aprendiendo"
        right={<Button label="Explorar" variant="link" onPress={() => router.push('/recursos')} />}
      />
      <NavRow
        icon="paw"
        title="Elige qué practicar"
        detail="Un bloque o un tema del temario"
        onPress={() => router.push('/temas')}
      />
      <NavRow
        icon="target"
        tone="warm"
        title={regions.length > 1 ? 'Cambiar comunidades' : 'Cambiar comunidad'}
        detail={regions.map((r) => r.name).join(', ')}
        onPress={() => router.push('/comunidades')}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  welcome: { gap: spacing.xs, marginTop: spacing.sm },
  hello: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
  title: { fontFamily: fonts.titleBold, fontSize: font.hero, color: colors.text },
  regionRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.sm },
  count: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
});
