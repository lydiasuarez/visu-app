import { Redirect, router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { TopicTreeList } from '@/components/TopicTreeList';
import { getCatalog, topicTree } from '@/core';
import { useStudy } from '@/session/store';
import { colors, font, fonts } from '@/theme';

/** Temas: árbol completo; cualquier nodo abre el selector de nivel. */
export default function TopicsScreen() {
  const { regionIds } = useStudy();
  const tree = useMemo(() => topicTree(getCatalog()), []);

  if (regionIds.length === 0) return <Redirect href="/" />;

  return (
    <Screen title="Temas" onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <Text style={styles.hint}>Elige un tema o estudia un bloque entero.</Text>
      <TopicTreeList
        nodes={tree}
        onSelect={(node) =>
          router.push({
            pathname: '/level',
            params: { topicId: node.topic.id, topicName: node.topic.name },
          })
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hint: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
});
