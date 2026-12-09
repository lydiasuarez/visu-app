import { Alert, Platform } from 'react-native';

/**
 * Avisos multiplataforma: en la web `Alert.alert` de react-native-web no hace
 * nada, así que se usan `window.alert` y `window.confirm`.
 */
export function showMessage(title: string, message?: string): void {
  if (Platform.OS === 'web') {
    window.alert(message ? `${title}\n\n${message}` : title);
    return;
  }
  Alert.alert(title, message);
}

export function askConfirm(
  title: string,
  message: string,
  confirmText = 'Aceptar',
): Promise<boolean> {
  if (Platform.OS === 'web') {
    return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  }
  return new Promise((resolve) => {
    Alert.alert(title, message, [
      { text: 'Cancelar', style: 'cancel', onPress: () => resolve(false) },
      { text: confirmText, style: 'destructive', onPress: () => resolve(true) },
    ]);
  });
}
