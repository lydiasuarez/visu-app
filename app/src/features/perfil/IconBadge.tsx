import { StyleSheet, View } from 'react-native';

import { Icon, type IconName } from '@/components/Icon';
import { colors, radius, solidShadow } from '@/theme';

interface Props {
  icon: IconName;
  /** Lado del cuadrado. */
  size?: number;
  /** Ligeramente girado, como el icono de la cabecera de Premium. */
  tilted?: boolean;
}

/** Icono dentro de un cuadrado redondeado verde suave (decorativo). */
export function IconBadge({ icon, size = 44, tilted = false }: Props) {
  return (
    <View
      style={[
        styles.badge,
        { width: size, height: size, borderRadius: size > 52 ? radius.xl : radius.md },
        tilted && styles.tilted,
      ]}
    >
      <Icon name={icon} size={Math.round(size / 2)} color={colors.primaryInk} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  tilted: {
    transform: [{ rotate: '-4deg' }],
    ...solidShadow(5, colors.primaryBorder),
  },
});
