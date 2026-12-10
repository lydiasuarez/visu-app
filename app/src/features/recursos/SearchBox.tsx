import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Icon } from '@/components/Icon';
import { border, colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

interface Props {
  value: string;
  onChange: (text: string) => void;
  placeholder: string;
}

/** Lupa con el mismo trazo que los iconos de la app. */
function SearchIcon() {
  return (
    <Svg
      width={22}
      height={22}
      viewBox="0 0 24 24"
      fill="none"
      stroke={colors.textMuted}
      strokeWidth={1.9}
      strokeLinecap="round"
    >
      <Circle cx="11" cy="11" r="7" />
      <Path d="m20 20-4-4" />
    </Svg>
  );
}

/** Caja de búsqueda del diseño, con botón para borrar lo escrito. */
export function SearchBox({ value, onChange, placeholder }: Props) {
  return (
    <View style={styles.box}>
      <SearchIcon />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        style={styles.input}
      />
      {value !== '' && (
        <Pressable
          onPress={() => onChange('')}
          accessibilityRole="button"
          accessibilityLabel="Borrar búsqueda"
          style={styles.clear}
        >
          <Icon name="close" size={18} color={colors.textMuted} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    minHeight: touchMin + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    borderRadius: radius.lg,
    borderWidth: border.regular,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(3),
  },
  input: {
    flex: 1,
    minHeight: touchMin,
    fontFamily: fonts.body,
    fontSize: font.body,
    color: colors.text,
  },
  clear: { width: touchMin, height: touchMin, alignItems: 'center', justifyContent: 'center' },
});
