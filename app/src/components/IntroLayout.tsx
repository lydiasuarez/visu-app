import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useEffect, useRef, type ReactNode } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, font, fonts, radius, solidShadow, spacing } from '@/theme';

import { Icon } from './Icon';
import { RoundIconButton } from './RoundIconButton';

const APP_ICON = require('../../assets/icon.png');
const BRAND_ICON = 38;
const ART_SHADOW = 7;
/** La ilustración ocupa el 40 % de la pantalla, sin bajar de 260 px. */
const ART_RATIO = 0.4;
const ART_MIN = 260;
const MAP_ICON = 48;

interface Props {
  /** Ilustración de arriba (foto o tarjeta). */
  art: ReactNode;
  /** Muestra un aspa para salir (p. ej. al cambiar de comunidad). */
  onClose?: () => void;
  /** Botón principal, abajo del todo. */
  footer: ReactNode;
  /** Al cambiar (p. ej. el número de paso), el contenido vuelve arriba. */
  scrollKey?: string | number;
  children: ReactNode;
}

/**
 * Pantallas de bienvenida del diseño: ilustración redondeada arriba (con la
 * marca) y el texto centrado debajo, con el botón al final.
 */
export function IntroLayout({ art, onClose, footer, scrollKey, children }: Props) {
  const { height } = useWindowDimensions();
  const scroll = useRef<ScrollViewInstance>(null);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [scrollKey]);
  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <ScrollView ref={scroll} contentContainerStyle={styles.scroll}>
        <View style={[styles.art, { height: Math.max(height * ART_RATIO, ART_MIN) }]}>
          {art}
          {/* Velo arriba para que la marca blanca se lea sobre cualquier foto. */}
          <LinearGradient colors={[colors.scrim, 'transparent']} style={styles.scrim} />
          <SafeAreaView edges={['top']} style={styles.artTop}>
            <View style={styles.brand}>
              <Image source={APP_ICON} style={styles.brandIcon} accessible={false} />
              <Text style={styles.brandText}>VISU</Text>
            </View>
            {onClose && <RoundIconButton icon="close" label="Cancelar" onPress={onClose} />}
          </SafeAreaView>
        </View>
        <View style={styles.content}>{children}</View>
        <View style={styles.footer}>{footer}</View>
      </ScrollView>
    </SafeAreaView>
  );
}

/** Tarjeta "España · Tu temario, a medida" del paso de elegir comunidad. */
export function MapArt() {
  return (
    <View style={styles.map}>
      <Icon name="target" size={MAP_ICON} color={colors.primaryText} />
      <Text style={styles.mapSmall}>España</Text>
      <Text style={styles.mapTitle}>Tu temario, a medida</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { flexGrow: 1 },
  art: {
    overflow: 'hidden',
    borderBottomLeftRadius: radius.xxl,
    borderBottomRightRadius: radius.xxl,
    backgroundColor: colors.primary,
    ...solidShadow(ART_SHADOW),
  },
  artTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
  },
  brand: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  brandIcon: { width: BRAND_ICON, height: BRAND_ICON, borderRadius: radius.md },
  brandText: {
    fontFamily: fonts.titleBold,
    fontSize: font.title,
    color: colors.primaryText,
  },
  scrim: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: spacing.xxl * 3,
  },
  content: {
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xl,
    gap: spacing.md,
  },
  footer: { marginTop: 'auto', padding: spacing.xl, paddingTop: spacing.lg },
  map: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm },
  mapSmall: { fontFamily: fonts.body, fontSize: font.small, color: colors.primaryText },
  mapTitle: { fontFamily: fonts.title, fontSize: font.title, color: colors.primaryText },
});
