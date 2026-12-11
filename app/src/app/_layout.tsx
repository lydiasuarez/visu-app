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
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { PhoneFrame } from '@/components/PhoneFrame';
import { loadSaved, useAccount, useHasRegions, useInDemo, useReady } from '@/session/store';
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
  const hasRegions = useHasRegions();
  const account = useAccount();
  // Con base de datos, la cuenta es obligatoria: sin sesión solo se ve el acceso
  // (y sigue ahí mientras llegan las comunidades de la cuenta recién iniciada).
  const needsAccount = account.enabled && (!account.signedIn || account.restoring);
  const app = !needsAccount && hasRegions;
  const welcome = !needsAccount && !hasRegions;
  // La demo (sin cuenta) solo abre el test y su resumen; nada más de la app.
  const demo = useInDemo() && needsAccount;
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
          {/* Primero la cuenta (si hay base de datos), luego la comunidad: sin
              comunidad elegida solo se ve la bienvenida (también por un enlace
              directo); con ella, la bienvenida ya no aparece. */}
          <Stack.Protected guard={app} redirectTo={needsAccount ? '/acceso' : '/bienvenida'}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="comunidades" options={{ presentation: 'modal' }} />
            <Stack.Screen name="level" options={{ presentation: 'modal' }} />
            <Stack.Screen name="temas" />
            <Stack.Screen name="recursos/tema/[topicId]" />
            <Stack.Screen name="recursos/especie/[itemId]" />
            <Stack.Screen name="perfil/premium" />
            <Stack.Screen name="perfil/revisor" />
          </Stack.Protected>
          <Stack.Protected guard={welcome} redirectTo={needsAccount ? '/acceso' : '/'}>
            <Stack.Screen name="bienvenida" />
          </Stack.Protected>
          <Stack.Protected guard={needsAccount} redirectTo={hasRegions ? '/' : '/bienvenida'}>
            <Stack.Screen name="acceso" />
          </Stack.Protected>
          <Stack.Protected
            guard={app || demo}
            redirectTo={needsAccount ? '/acceso' : '/bienvenida'}
          >
            <Stack.Screen name="quiz" options={{ gestureEnabled: false }} />
            <Stack.Screen name="results" options={{ gestureEnabled: false }} />
          </Stack.Protected>
        </Stack>
      </PhoneFrame>
    </SafeAreaProvider>
  );
}
