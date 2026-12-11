import type { DataExportFile } from '@/core';

/** En la web: descarga el archivo (la hoja de compartir del navegador no admite archivos locales). */
export async function shareFile({ fileName, text }: DataExportFile): Promise<boolean> {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Se libera después: algunos navegadores leen el enlace un poco más tarde.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return true;
}
