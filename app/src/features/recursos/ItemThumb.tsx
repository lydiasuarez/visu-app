import { Image } from 'expo-image';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { photoSource } from '@/components/imageSource';
import type { Item } from '@/core/types';
import { colors } from '@/theme';

interface Props {
  item: Item;
  style?: StyleProp<ViewStyle>;
}

/** Miniatura con la primera foto de la ficha (decorativa: el nombre va al lado). */
export function ItemThumb({ item, style }: Props) {
  const imageId = item.image_ids[0];
  return (
    <View style={[styles.thumb, style]}>
      {imageId && (
        <Image
          source={photoSource(imageId)}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={150}
          accessible={false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  thumb: { overflow: 'hidden', backgroundColor: colors.disabledSoft },
});
