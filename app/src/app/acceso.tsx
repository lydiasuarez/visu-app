import { useEffect, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import { Announcer } from '@/components/Announcer';
import { Button } from '@/components/Button';
import { IconArt, IntroLayout, IntroText } from '@/components/IntroLayout';
import { TextField } from '@/components/TextField';
import {
  CODE_LENGTH,
  authErrorMessage,
  cleanCode,
  isCompleteCode,
  isValidEmail,
  type AuthError,
} from '@/core';
import { confirmEmailCode, requestEmailCode, type AuthResult } from '@/session/account';
import { colors, font, fonts, spacing } from '@/theme';

type Step = 'email' | 'code';

/** Sin red, Supabase puede lanzar en vez de devolver un error. */
const OFFLINE: AuthError = { code: 'offline', message: '' };

async function attempt(run: () => Promise<AuthResult>): Promise<string | null> {
  try {
    const result = await run();
    return result.ok ? null : authErrorMessage(result);
  } catch {
    return authErrorMessage(OFFLINE);
  }
}

/**
 * Acceso con código por email, sin contraseñas (ver docs/09-base-de-datos.md).
 * Al acertar el código, la raíz deja pasar sola a la app.
 */
export default function AccessScreen() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const onCode = step === 'code';

  const changeEmail = () => {
    setStep('email');
    setCode('');
    setError(null);
    setNotice('');
  };

  // Atrás en Android, en el paso del código: vuelve al email.
  useEffect(() => {
    if (!onCode) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      changeEmail();
      return true;
    });
    return () => sub.remove();
  }, [onCode]);

  const send = async (again = false) => {
    if (!isValidEmail(email)) {
      setError('Escribe un email válido, por ejemplo nombre@correo.es.');
      return;
    }
    setBusy(true);
    setError(null);
    const failure = await attempt(() => requestEmailCode(email));
    setBusy(false);
    if (failure) return setError(failure);
    setStep('code');
    setNotice(again ? 'Te hemos enviado un código nuevo.' : '');
  };

  const enter = async () => {
    if (!isCompleteCode(code)) {
      setError(`Escribe las ${CODE_LENGTH} cifras del código.`);
      return;
    }
    setBusy(true);
    setError(null);
    const failure = await attempt(() => confirmEmailCode(email, code));
    // Si ha ido bien, se queda en «Entrando…» hasta que la raíz cambie de pantalla.
    if (failure) {
      setBusy(false);
      setError(failure);
    }
  };

  return (
    <IntroLayout
      scrollKey={step}
      art={<IconArt icon="mail" small="Sin contraseñas" title="Entra con tu email" />}
      footer={
        onCode ? (
          <Button label={busy ? 'Entrando…' : 'Entrar'} onPress={enter} disabled={busy} />
        ) : (
          <Button
            label={busy ? 'Enviando…' : 'Enviarme un código'}
            onPress={() => send()}
            disabled={busy}
          />
        )
      }
    >
      {onCode ? (
        <IntroText
          eyebrow="Revisa tu email"
          title={['Escribe el ', 'código', '']}
          lead={`Te lo hemos enviado a ${email.trim()}. Puede tardar un minuto: mira también en el correo no deseado.`}
        />
      ) : (
        <IntroText
          eyebrow="Te damos la bienvenida"
          title={['Entra en ', 'VISU', '']}
          lead="Escribe tu email y te enviaremos un código para entrar. Si aún no tienes cuenta, se crea sola."
        />
      )}

      <View style={styles.form}>
        {onCode ? (
          <TextField
            key="code"
            label={`Código de ${CODE_LENGTH} cifras`}
            value={code}
            onChange={(text) => setCode(cleanCode(text))}
            placeholder="123456"
            inputMode="numeric"
            keyboardType="number-pad"
            autoComplete="one-time-code"
            textContentType="oneTimeCode"
            returnKeyType="go"
            onSubmitEditing={enter}
            editable={!busy}
            error={error}
            large
            autoFocus
          />
        ) : (
          <TextField
            key="email"
            label="Tu email"
            value={email}
            onChange={setEmail}
            placeholder="nombre@correo.es"
            inputMode="email"
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={() => send()}
            editable={!busy}
            error={error}
          />
        )}
        {notice !== '' && <Text style={styles.notice}>{notice}</Text>}
      </View>

      {onCode && (
        <View style={styles.links}>
          <Button
            variant="link"
            label="Reenviar el código"
            onPress={() => send(true)}
            disabled={busy}
          />
          <Button variant="link" label="Usar otro email" onPress={changeEmail} disabled={busy} />
        </View>
      )}
      {/* El botón de abajo no cambia de sitio: se anuncia el paso nuevo. */}
      <Announcer message={onCode ? `Te hemos enviado un código a ${email.trim()}.` : ''} />
    </IntroLayout>
  );
}

const styles = StyleSheet.create({
  form: { alignSelf: 'stretch', gap: spacing.sm },
  notice: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.correct },
  links: { alignSelf: 'stretch', gap: spacing.xs },
});
