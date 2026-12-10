import { useState } from 'react';

import { askConfirm, showMessage } from '@/components/dialogs';
import { DELETE_ACCOUNT_WARNING, signOutWarning } from '@/core';
import { deleteAccount, signOut, uploadPending } from '@/session/account';

import { SettingsList, SettingsRow } from './SettingsList';

type Busy = 'signOut' | 'delete' | null;

/**
 * Cuenta en el perfil: cerrar sesión (avisando si algo no se ha subido) y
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
