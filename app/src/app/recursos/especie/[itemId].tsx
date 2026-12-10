import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { commonNames, regionNames, sharedRankText } from '@/components/format';
import { heading } from '@/components/heading';
import { Icon } from '@/components/Icon';
import { goBack } from '@/components/navigation';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { examItems, getCatalog } from '@/core';
import { lookalikes, sheetPosition, taxonomyRows, topicLabel } from '@/core/atlas';
import { openSheet } from '@/features/recursos/navigation';
import { PhotoCarousel } from '@/features/recursos/PhotoCarousel';
import { SpeciesRow } from '@/features/recursos/SpeciesRow';
import { TaxonomyTree } from '@/features/recursos/TaxonomyTree';
import { ReportSheet } from '@/features/reportes/ReportSheet';
import { useAccount, useStudy } from '@/session/store';
import { border, colors, font, fonts, overline, spacing } from '@/theme';

/** Ficha de una especie: fotos, nombres, taxonomía y especies parecidas. */
export default function SpeciesSheetScreen() {
  const { itemId } = useLocalSearchParams<{ itemId: string }>();
  const { regionIds } = useStudy();
  const catalog = getCatalog();
  const item = catalog.items.find((i) => i.id === itemId);
  const account = useAccount();
  const [reporting, setReporting] = useState(false);
  const [photoId, setPhotoId] = useState<string | null>(null);

  const similar = useMemo(
    () => (item ? lookalikes(catalog, item, examItems(catalog, { regionIds })) : []),
    [catalog, item, regionIds],
  );
  const position = useMemo(
    () => (item ? sheetPosition(catalog, item, regionIds) : null),
    [catalog, item, regionIds],
  );

  const back = () => goBack('/recursos');
  if (!item) {
    return (
      <Screen title="Ficha" onBack={back}>
        <Text style={styles.muted}>No se ha encontrado esta ficha.</Text>
      </Screen>
    );
  }

  const eyebrow = [item.taxonomy_es?.class, item.taxonomy_es?.order].filter(Boolean).join(' · ');
  const common = commonNames(item);

  return (
    <Screen
      title="Ficha"
      onBack={back}
      overlay={
        reporting && (
          <ReportSheet
            itemId={item.id}
            imageId={photoId ?? item.image_ids[0] ?? null}
            onClose={() => setReporting(false)}
          />
        )
      }
    >
      <PhotoCarousel
        imageIds={item.image_ids}
        name={item.answer.name}
        chips={regionNames(catalog, item, regionIds)}
        onChange={setPhotoId}
      />

      <View style={styles.names}>
        {eyebrow !== '' && <Text style={styles.eyebrow}>{eyebrow}</Text>}
        <Text style={styles.title} {...heading(2)}>
          {item.answer.name}
        </Text>
        {common !== '' && <Text style={styles.common}>{common}</Text>}
      </View>

      {position && (
        <View style={styles.status}>
          <View style={styles.statusTopic}>
            <Icon name="study" size={16} color={colors.primaryInk} />
            <Text style={styles.statusTopicText}>{topicLabel(position.topic).title}</Text>
          </View>
          <Text style={styles.muted}>
            Ficha {position.index} de {position.total}
          </Text>
        </View>
      )}

      <SectionHead title="Taxonomía" />
      <TaxonomyTree rows={taxonomyRows(item)} />

      {similar.length > 0 && (
        <>
          <SectionHead title="Se puede confundir con" />
          <View style={styles.list}>
            {similar.map((s) => (
              <SpeciesRow
                key={s.item.id}
                item={s.item}
                detail={s.confusion?.differences || sharedRankText(s.sharedRank)}
                onPress={() => openSheet(s.item.id)}
              />
            ))}
          </View>
        </>
      )}

      {account.enabled && (
        <Button
          label="Reportar un problema"
          variant="link"
          icon="flag"
          onPress={() => setReporting(true)}
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  names: { gap: spacing.xs, marginTop: spacing.sm },
  eyebrow: { ...overline, fontFamily: fonts.black, color: colors.primaryInk },
  title: { fontFamily: fonts.italic, fontSize: font.hero, color: colors.text },
  common: { fontFamily: fonts.body, fontSize: font.large, color: colors.textMuted },
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: border.thin,
    borderBottomWidth: border.thin,
    borderColor: colors.border,
  },
  statusTopic: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  statusTopicText: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.primaryInk },
  muted: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  list: { gap: spacing.md },
});
