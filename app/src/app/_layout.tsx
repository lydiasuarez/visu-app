import { Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import {
  Nunito_600SemiBold,
  Nunito_700Bold_Italic,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { useEffect } from 'react';

import { PhoneFrame } from '@/components/PhoneFrame';
import { loadSaved, useReady } from '@/session/store';
import { colors } from '@/theme';

/** Navegación raíz: una pila sin cabecera nativa (cada pantalla dibuja la suya). */
export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    Nunito_600SemiBold,
    Nunito_700Bold_Italic,
    Nunito_800ExtraBold,
    Nunito_900Black,
  });

  const ready = useReady();
  useEffect(() => {
    void loadSaved();
  }, []);

  // Sin esto, el texto aparecería un instante con la fuente del sistema, y
  // tras recargar se volvería al inicio antes de leer las comunidades guardadas.
  if ((!fontsLoaded && !fontError) || !ready) return null;

  return (
    <SafeAreaProvider>
      <PhoneFrame>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        >
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="bienvenida" />
          <Stack.Screen name="comunidades" options={{ presentation: 'modal' }} />
          <Stack.Screen name="level" options={{ presentation: 'modal' }} />
          <Stack.Screen name="quiz" options={{ gestureEnabled: false }} />
          <Stack.Screen name="results" options={{ gestureEnabled: false }} />
          <Stack.Screen name="design" />
        </Stack>
      </PhoneFrame>
    </SafeAreaProvider>
  );
}
