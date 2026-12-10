import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { NavRow } from '@/components/NavRow';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { photoSource } from '@/components/imageSource';
import { examItems, getCatalog, topicTree, withSpecies, type TopicNode } from '@/core';
import { useStudy } from '@/session/store';
import { colors, font, fonts, overline, radius, solidShadow, spacing } from '@/theme';
import { goBack } from '@/components/navigation';
import { especies } from '@/components/format';

const COVER_HEIGHT = 200;

function configure(node: TopicNode) {
  router.push({
    pathname: '/level',
    params: { topicId: node.topic.id, topicName: node.topic.name },
  });
}

/** Elegir qué practicar: portada del bloque y sus temas numerados (como en el diseño). */
export default function TopicsScreen() {
  const { regionIds } = useStudy();
  const catalog = getCatalog();
  // Solo los temas con especies en sus comunidades: el resto no se puede practicar.
  const blocks = withSpecies(topicTree(catalog, regionIds));
  const back = () => goBack('/practicar');

  return (
    <Screen title="Elige qué practicar" onBack={back}>
      {blocks.map((block) => {
        const cover = examItems(catalog, { regionIds, topicId: block.topic.id })[0];
        return (
          <View key={block.topic.id} style={styles.block}>
            <View style={styles.cover}>
              {cover && (
                <Image
                  source={photoSource(cover.image_ids[0])}
                  style={StyleSheet.absoluteFill}
                  contentFit="cover"
                  accessible={false}
                />
              )}
              <LinearGradient
                colors={['transparent', colors.scrim, colors.photoBackground]}
                style={StyleSheet.absoluteFill}
              />
              <View style={styles.coverText}>
                <Text style={styles.coverEyebrow}>Bloque</Text>
                <Text style={styles.coverTitle} accessibilityRole="header">
                  {block.topic.name}
                </Text>
                <Text style={styles.coverDetail}>{especies(block.examCount)}</Text>
              </View>
            </View>
            <Button
              label={`Practicar todo ${block.topic.name}`}
              icon="study"
              onPress={() => configure(block)}
            />
            {block.children.map((group) => (
              <View key={group.topic.id} style={styles.group}>
                <SectionHead
                  title={group.topic.name}
                  right={
                    <Button
                      label="Todo"
                      accessibilityLabel={`Practicar todo ${group.topic.name}`}
                      variant="link"
                      onPress={() => configure(group)}
                    />
                  }
                />
                {group.children.map((topic, i) => (
                  <NavRow
                    key={topic.topic.id}
                    number={String(i + 1).padStart(2, '0')}
                    title={topic.topic.name}
                    detail={especies(topic.examCount)}
                    onPress={() => configure(topic)}
                  />
                ))}
              </View>
            ))}
          </View>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.md },
  cover: {
    height: COVER_HEIGHT,
    borderRadius: radius.xxl,
    borderWidth: 3,
    borderColor: colors.surface,
    overflow: 'hidden',
    backgroundColor: colors.photoBackground,
    ...solidShadow(6),
  },
  coverText: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: spacing.lg },
  coverEyebrow: { ...overline, color: colors.primaryText },
  coverTitle: { fontFamily: fonts.titleBold, fontSize: font.heading, color: colors.primaryText },
  coverDetail: { fontFamily: fonts.body, fontSize: font.small, color: colors.primaryText },
  group: { gap: spacing.sm },
});
