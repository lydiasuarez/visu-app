import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

import { Icon } from './Icon';

const APP_ICON = require('../../assets/icon.png');
const BRAND_ICON = 38;
const ART_SHADOW = 7;

interface Props {
  /** Ilustración de arriba (foto o tarjeta). */
  art: ReactNode;
  /** Muestra un aspa para salir (p. ej. al cambiar de comunidad). */
  onClose?: () => void;
  /** Botón principal, abajo del todo. */
  footer: ReactNode;
  children: ReactNode;
}

/**
 * Pantallas de bienvenida del diseño: ilustración redondeada arriba (con la
 * marca) y el texto centrado debajo, con el botón al final.
 */
export function IntroLayout({ art, onClose, footer, children }: Props) {
  const { height } = useWindowDimensions();
  return (
    <SafeAreaView style={styles.safe} edges={['bottom', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={[styles.art, { height: Math.max(height * 0.4, 260) }]}>
          {art}
          <SafeAreaView edges={['top']} style={styles.artTop}>
            <View style={styles.brand}>
              <Image source={APP_ICON} style={styles.brandIcon} accessible={false} />
              <Text style={styles.brandText}>VISU</Text>
            </View>
            {onClose && (
              <Pressable
                onPress={onClose}
                accessibilityRole="button"
                accessibilityLabel="Cancelar"
                style={styles.close}
              >
                <Icon name="close" />
              </Pressable>
            )}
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
      <Icon name="target" size={48} color={colors.primaryText} />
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
    textShadowColor: colors.photoBackground,
    textShadowRadius: 6,
  },
  close: {
    width: touchMin,
    height: touchMin,
    borderRadius: touchMin / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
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
