import { router, useFocusEffect } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, Text, View } from 'react-native';

import { Announcer } from '@/components/Announcer';
import { Button } from '@/components/Button';
import { CodeInput } from '@/components/CodeInput';
import { IconArt, IntroLayout, IntroText } from '@/components/IntroLayout';
import { TextField } from '@/components/TextField';
import {
  CODE_LENGTH,
  CODE_MINUTES,
  RESEND_SECONDS,
  authErrorMessage,
  cleanCode,
  isCompleteCode,
  isValidEmail,
  resendLabel,
  retryAfterSeconds,
  type AuthError,
} from '@/core';
import { confirmEmailCode, requestEmailCode, type AuthResult } from '@/session/account';
import { endDemo, startDemo } from '@/session/store';
import { colors, font, fonts, spacing } from '@/theme';

type Step = 'email' | 'code';

/** Sin red, Supabase puede lanzar en vez de devolver un error. */
const OFFLINE: AuthError = { code: 'offline', message: '' };

async function attempt(run: () => Promise<AuthResult>): Promise<AuthError | null> {
  try {
    const result = await run();
    return result.ok ? null : result;
  } catch {
    return OFFLINE;
  }
}

/** Cuenta atrás en segundos (para «Reenviar el código en N s»). */
function useCountdown() {
  const [left, setLeft] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => () => clearInterval(timer.current ?? undefined), []);
  const start = (seconds: number) => {
    clearInterval(timer.current ?? undefined);
    setLeft(seconds);
    timer.current = setInterval(() => {
      setLeft((s) => {
        if (s <= 1) clearInterval(timer.current ?? undefined);
        return Math.max(0, s - 1);
      });
    }, 1000);
  };
  return [left, start] as const;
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
  const [wait, startWait] = useCountdown();
  const onCode = step === 'code';

  const changeEmail = () => {
    setStep('email');
    setCode('');
    setError(null);
    setNotice('');
  };

  // Al volver aquí desde la demo (terminada o no), se descarta: el test y el
  // resumen dejan de abrirse sin cuenta.
  useFocusEffect(endDemo);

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
    if (failure) {
      // Demasiado pronto: el botón cuenta los segundos que faltan.
      const seconds = retryAfterSeconds(failure);
      if (seconds !== null) startWait(seconds);
      if (seconds !== null && !onCode) setStep('code');
      setNotice('');
      return setError(authErrorMessage(failure));
    }
    startWait(RESEND_SECONDS);
    setStep('code');
    setNotice(again ? 'Te hemos enviado un código nuevo. Los anteriores ya no sirven.' : '');
  };

  const enter = async (value = code) => {
    if (!isCompleteCode(value)) {
      setError(`Escribe las ${CODE_LENGTH} cifras del código.`);
      return;
    }
    setBusy(true);
    setError(null);
    const failure = await attempt(() => confirmEmailCode(email, value));
    // Si ha ido bien, se queda en «Entrando…» hasta que la raíz cambie de pantalla.
    if (failure) {
      setBusy(false);
      setError(authErrorMessage(failure));
    }
  };

  // Al completar las cifras (escritas, pegadas o rellenadas por el móvil), entra solo.
  const typeCode = (text: string) => {
    const clean = cleanCode(text);
    setCode(clean);
    if (clean.length === CODE_LENGTH && clean !== code && !busy) void enter(clean);
  };

  const tryDemo = () => {
    if (startDemo() > 0) router.push('/quiz');
  };

  return (
    <IntroLayout
      scrollKey={step}
      art={<IconArt icon="mail" small="Sin contraseñas" title="Entra con tu email" />}
      footer={
        onCode ? (
          <Button label={busy ? 'Entrando…' : 'Entrar'} onPress={() => enter()} disabled={busy} />
        ) : (
          <>
            <Button
              label={busy ? 'Enviando…' : 'Enviarme un código'}
              onPress={() => send()}
              disabled={busy}
            />
            {/* Para ver cómo funciona antes de dar el email (no se guarda nada). */}
            <Button variant="text" label="Probar sin cuenta" onPress={tryDemo} disabled={busy} />
          </>
        )
      }
    >
      {onCode ? (
        <IntroText
          eyebrow="Revisa tu email"
          title={['Escribe el ', 'código', '']}
          lead={`Te lo hemos enviado a ${email.trim()}. Puede tardar un minuto: mira también en el correo no deseado. Sirve durante ${CODE_MINUTES} minutos.`}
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
          <CodeInput
            label={`Código de ${CODE_LENGTH} cifras`}
            length={CODE_LENGTH}
            value={code}
            onChange={typeCode}
            onSubmit={() => enter()}
            editable={!busy}
            error={error}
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
            label={resendLabel(wait)}
            onPress={() => send(true)}
            disabled={busy || wait > 0}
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
