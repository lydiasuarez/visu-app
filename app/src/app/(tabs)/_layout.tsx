import { Redirect, Tabs } from 'expo-router';

import { Icon, type IconName } from '@/components/Icon';
import { useStudy } from '@/session/store';
import { colors, fonts } from '@/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Inicio', icon: 'home' },
  { name: 'practicar', title: 'Practicar', icon: 'target' },
  { name: 'recursos', title: 'Recursos', icon: 'study' },
  { name: 'perfil', title: 'Perfil', icon: 'user' },
];

/** Pestañas de abajo (como en el diseño). Sin comunidad elegida, primero la bienvenida. */
export default function TabsLayout() {
  const { regionIds } = useStudy();
  if (regionIds.length === 0) return <Redirect href="/bienvenida" />;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryInk,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: { fontFamily: fonts.bodyBold },
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color }) => <Icon name={tab.icon} color={String(color)} />,
          }}
        />
      ))}
    </Tabs>
  );
}
