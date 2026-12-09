import { useEffect } from 'react';
import { AccessibilityInfo, Platform, StyleSheet, Text } from 'react-native';

/**
 * Anuncia `message` al lector de pantalla cada vez que cambia, sin mostrar nada.
 * En iOS/Android usa announceForAccessibility; en la web (donde esa función no
 * hace nada) una región aria-live invisible.
 */
export function Announcer({ message }: { message: string }) {
  useEffect(() => {
    if (Platform.OS !== 'web' && message) AccessibilityInfo.announceForAccessibility(message);
  }, [message]);

  if (Platform.OS !== 'web') return null;
  return (
    <Text style={styles.hidden} aria-live="polite">
      {message}
    </Text>
  );
}

// Oculto a la vista pero no a los lectores de pantalla (no usar display: none).
const styles = StyleSheet.create({
  hidden: { position: 'absolute', width: 1, height: 1, overflow: 'hidden', opacity: 0 },
});
