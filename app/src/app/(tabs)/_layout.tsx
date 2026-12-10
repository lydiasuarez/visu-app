import { Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '@/components/Icon';
import { colors, font, fonts, spacing, touchMin } from '@/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Inicio', icon: 'home' },
  { name: 'practicar', title: 'Practicar', icon: 'target' },
  { name: 'recursos', title: 'Recursos', icon: 'study' },
  { name: 'perfil', title: 'Perfil', icon: 'user' },
];

const LABEL_LINE = font.small + 5;
const BAR_HEIGHT = touchMin + LABEL_LINE;

/** Pestañas de abajo (como en el diseño). */
export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primaryInk,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarLabelStyle: {
          fontFamily: fonts.bodyBold,
          fontSize: font.small,
          lineHeight: LABEL_LINE,
        },
        // Alto suficiente para icono + nombre sin recortar (más la zona segura de abajo).
        tabBarStyle: {
          height: BAR_HEIGHT + bottom,
          paddingTop: spacing.xs,
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
        },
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
