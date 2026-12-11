import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

import type { DataExportFile } from '@/core';

/**
 * En el móvil: guarda el archivo en la caché y abre la hoja de compartir del
 * sistema (guardar en Archivos, enviarlo por correo…). false si no se puede;
 * lanza si falla al escribirlo o al compartirlo.
 */
export async function shareFile({ fileName, text }: DataExportFile): Promise<boolean> {
  if (!(await Sharing.isAvailableAsync())) return false;
  const file = new File(Paths.cache, fileName);
  try {
    file.create({ overwrite: true });
    await file.write(text);
    await Sharing.shareAsync(file.uri, {
      mimeType: 'application/json',
      UTI: 'public.json',
      dialogTitle: 'Tus datos de VISU',
    });
    return true;
  } finally {
    // Son datos personales: no se quedan en la caché del móvil.
    if (file.exists) file.delete();
  }
}
