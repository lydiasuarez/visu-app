import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { DataExportFile } from '@/core';

/**
 * En el móvil: guarda el archivo en la caché y abre la hoja de compartir del
 * sistema (guardar en Archivos, enviarlo por correo…). false si no se puede.
 */
export async function shareFile({ fileName, text }: DataExportFile): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  const file = new File(Paths.cache, fileName);
  file.create({ overwrite: true });
  await file.write(text);
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    UTI: 'public.json',
    dialogTitle: 'Tus datos de VISU',
  });
  return true;
}
