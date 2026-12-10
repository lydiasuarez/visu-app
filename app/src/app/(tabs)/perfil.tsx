import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { Chip } from '@/components/Chip';
import { Icon } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { getCatalog } from '@/core';
import { AccountSection } from '@/features/perfil/AccountSection';
import { PremiumCard } from '@/features/perfil/PremiumCard';
import { SettingsList, SettingsRow } from '@/features/perfil/SettingsList';
import { useAccount, useStudy } from '@/session/store';
import { border, colors, font, fonts, solidShadow, spacing } from '@/theme';

const AVATAR = 76;

/** Pestaña Perfil: comunidades, plan (todo abierto en la beta) y ajustes. */
export default function ProfileScreen() {
  const { regionIds } = useStudy();
  const account = useAccount();
  const catalog = getCatalog();
  const regionText = catalog.regions
    .filter((r) => regionIds.includes(r.id))
    .map((r) => r.name)
    .join(', ');

  return (
    <Screen title="Perfil" inTabs>
      {/* Aún no hay cuentas: ni nombre ni iniciales inventadas. */}
      <View style={styles.head}>
        <View style={styles.avatar}>
          <Icon name="user" size={36} color={colors.primaryInk} />
        </View>
        <Text style={styles.name}>Opositor/a · {regionText}</Text>
        {/* El chip se alinea a la izquierda de su caja: esta caja lo centra. */}
        <View>
          <Chip label="Acceso completo durante la beta" />
        </View>
      </View>

      <PremiumCard
        title="VISU Premium"
        detail="Durante la beta, todo está abierto"
        onPress={() => router.push('/perfil/premium')}
      />

      <SettingsList>
        <SettingsRow
          icon="target"
          title="Región y examen"
          detail={regionText}
          onPress={() => router.push('/comunidades')}
        />
        <SettingsRow icon="clock" title="Objetivo diario" />
        <SettingsRow icon="flame" title="Recordatorios" />
        <SettingsRow icon="settings" title="Apariencia" />
        <SettingsRow
          icon="shield"
          title="Panel del revisor"
          detail="Incidencias en fotos y fichas"
          onPress={() => router.push('/perfil/revisor')}
          last
        />
      </SettingsList>

      {account.enabled && <AccountSection email={account.email} />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.md },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    borderWidth: border.thick,
    borderColor: colors.surface,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
    ...solidShadow(4, colors.primaryBorder),
  },
  name: {
    fontFamily: fonts.title,
    fontSize: font.title,
    color: colors.text,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
});
