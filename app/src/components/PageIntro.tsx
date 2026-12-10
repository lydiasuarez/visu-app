import { StyleSheet, Text, View } from 'react-native';

import { colors, font, fonts, overline, spacing } from '@/theme';

interface Props {
  eyebrow: string;
  title: string;
  text?: string;
}

/** Cabecera de página del diseño: antetítulo verde, título grande y una línea de ayuda. */
export function PageIntro({ eyebrow, title, text }: Props) {
  return (
    <View style={styles.intro}>
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.title} accessibilityRole="header">
        {title}
      </Text>
      {text && <Text style={styles.text}>{text}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { gap: spacing.xs },
  eyebrow: { ...overline, fontFamily: fonts.black, color: colors.primaryInk },
  title: { fontFamily: fonts.titleBold, fontSize: font.heading, color: colors.text },
  text: { fontFamily: fonts.body, fontSize: font.body, color: colors.textMuted },
});
