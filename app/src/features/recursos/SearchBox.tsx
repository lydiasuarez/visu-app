import { Pressable, StyleSheet } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { Icon } from '@/components/Icon';
import { TextField } from '@/components/TextField';
import { colors, touchMin } from '@/theme';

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
    <TextField
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      returnKeyType="search"
      leading={<SearchIcon />}
      trailing={
        value !== '' && (
          <Pressable
            onPress={() => onChange('')}
            accessibilityRole="button"
            accessibilityLabel="Borrar búsqueda"
            style={styles.clear}
          >
            <Icon name="close" size={18} color={colors.textMuted} />
          </Pressable>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  clear: { width: touchMin, height: touchMin, alignItems: 'center', justifyContent: 'center' },
});
