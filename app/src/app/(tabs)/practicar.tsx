import { router } from 'expo-router';
import { useMemo } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Screen } from '@/components/Screen';
import { TopicTreeList } from '@/components/TopicTreeList';
import { getCatalog, topicTree } from '@/core';
import { colors, font, fonts } from '@/theme';

/** Pestaña Practicar: árbol de temas; cualquier nodo abre la configuración. */
export default function PracticeScreen() {
  const tree = useMemo(() => topicTree(getCatalog()), []);

  return (
    <Screen title="Practicar" inTabs>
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
