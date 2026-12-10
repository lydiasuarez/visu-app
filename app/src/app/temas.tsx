import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/components/Button';
import { especies } from '@/components/format';
import { goBack } from '@/components/navigation';
import { NavRow } from '@/components/NavRow';
import { PhotoCover } from '@/components/PhotoCover';
import { Screen } from '@/components/Screen';
import { SectionHead } from '@/components/SectionHead';
import { examItems, getCatalog, topicTree, withSpecies, type TopicNode } from '@/core';
import { useStudy } from '@/session/store';
import { spacing } from '@/theme';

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
            <PhotoCover
              imageId={cover?.image_ids[0]}
              eyebrow="Bloque"
              title={block.topic.name}
              detail={especies(block.examCount)}
            />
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
  group: { gap: spacing.sm },
});
