import { useState } from 'react';

import { askConfirm, showMessage } from '@/components/dialogs';
import {
  DATA_EXPORT_OFFLINE,
  DATA_EXPORT_UNAVAILABLE,
  DELETE_ACCOUNT_WARNING,
  dataExportNotice,
  signOutWarning,
} from '@/core';
import { deleteAccount, exportMyData, signOut, uploadPending } from '@/session/account';
import { shareFile } from '@/session/shareFile';

import { SettingsList, SettingsRow } from './SettingsList';

type Busy = 'export' | 'signOut' | 'delete' | null;

/**
 * Cuenta en el perfil: descargar mis datos (RGPD), cerrar sesión (avisando si algo no se ha subido) y
 * borrar la cuenta (con confirmación). Al terminar, la raíz vuelve al acceso.
 */
export function AccountSection({ email }: { email: string | null }) {
  const [busy, setBusy] = useState<Busy>(null);

  const run = async (what: Exclude<Busy, null>, task: () => Promise<void>) => {
    setBusy(what);
    try {
      await task();
    } finally {
      setBusy(null);
    }
  };

  // Puede tardar (sube lo pendiente y prepara todo): la fila dice que está trabajando.
  const download = () =>
    run('export', async () => {
      const result = await exportMyData();
      if (!result) return showMessage('No se han podido preparar tus datos', DATA_EXPORT_OFFLINE);
      const saved = await shareFile(result.file).catch(() => false);
      if (!saved) {
        return showMessage('No se ha podido guardar el archivo', DATA_EXPORT_UNAVAILABLE);
      }
      const notice = dataExportNotice(result.unsent);
      if (notice) showMessage('Tus datos, casi completos', notice);
    });

  const leave = () =>
    run('signOut', async () => {
      const warning = signOutWarning(await uploadPending());
      if (warning && !(await askConfirm('¿Cerrar sesión?', warning, 'Cerrar sesión'))) return;
      await signOut();
    });

  const remove = () =>
    run('delete', async () => {
      if (!(await askConfirm('¿Borrar tu cuenta?', DELETE_ACCOUNT_WARNING, 'Borrar cuenta')))
        return;
      if (!(await deleteAccount())) {
        showMessage(
          'No se ha podido borrar la cuenta',
          'Hace falta conexión a internet. No se ha borrado nada: inténtalo de nuevo con conexión.',
        );
      }
    });

  return (
    <SettingsList>
      <SettingsRow
        icon="download"
        title="Descargar mis datos"
        detail={busy === 'export' ? 'Preparando tus datos…' : 'Todo lo que VISU guarda de ti'}
        onPress={download}
        busy={busy !== null}
      />
      <SettingsRow
        icon="logout"
        title="Cerrar sesión"
        detail={busy === 'signOut' ? 'Guardando tus sesiones…' : (email ?? undefined)}
        onPress={leave}
        busy={busy !== null}
      />
      <SettingsRow
        icon="trash"
        title="Borrar mi cuenta"
        detail={busy === 'delete' ? 'Borrando…' : 'Tu cuenta y todo tu historial'}
        onPress={remove}
        busy={busy !== null}
        danger
        last
      />
    </SettingsList>
  );
}
