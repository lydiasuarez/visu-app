import { StyleSheet, View } from 'react-native';

import { colors, radius, solidShadow, tilt } from '@/theme';

import { Icon, type IconName } from './Icon';

export type IconTileTone =
  'primary' | 'accent' | 'lilac' | 'warm' | 'correct' | 'neutral' | 'solid' | 'surface';

interface Props {
  icon: IconName;
  tone?: IconTileTone;
  /** Lado del cuadrado. */
  size?: number;
  /** Ligeramente girado y con sombra sólida (cabeceras y tarjetas destacadas). */
  tilted?: boolean;
}

/** Icono dentro de un cuadrado redondeado de color (decorativo: oculto al lector de pantalla). */
export function IconTile({ icon, tone = 'primary', size = 44, tilted = false }: Props) {
  const { background, ink, shadow } = TONES[tone];
  return (
    <View
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.tile,
        {
          width: size,
          height: size,
          borderRadius: size >= 60 ? radius.xl : size >= 48 ? radius.lg : radius.md,
          backgroundColor: background,
        },
        tilted && { transform: [{ rotate: tilt }], ...solidShadow(size > 52 ? 5 : 4, shadow) },
      ]}
    >
      <Icon name={icon} size={Math.min(MAX_ICON, Math.round(size / 2))} color={ink} />
    </View>
  );
}

/** Como en Figma: el icono no pasa de 28 px aunque el recuadro sea grande. */
const MAX_ICON = 28;

const TONES: Record<IconTileTone, { background: string; ink: string; shadow: string }> = {
  primary: { background: colors.primarySoft, ink: colors.primaryInk, shadow: colors.primaryBorder },
  accent: { background: colors.accentSoft, ink: colors.accentInk, shadow: colors.accent },
  lilac: { background: colors.lilacSoft, ink: colors.lilacInk, shadow: colors.lilac },
  warm: { background: colors.warmSoft, ink: colors.warmInk, shadow: colors.warmBorder },
  correct: { background: colors.correctSoft, ink: colors.correct, shadow: colors.correctBorder },
  neutral: { background: colors.disabledSoft, ink: colors.textMuted, shadow: colors.border },
  solid: { background: colors.primary, ink: colors.primaryText, shadow: colors.primaryShadow },
  surface: { background: colors.surface, ink: colors.textMuted, shadow: colors.border },
};

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center' },
});
