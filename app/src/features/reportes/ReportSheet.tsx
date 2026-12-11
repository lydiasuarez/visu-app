import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { ChoiceCard } from '@/components/ChoiceCard';
import { heading } from '@/components/heading';
import { IconTile } from '@/components/IconTile';
import { PageIntro } from '@/components/PageIntro';
import { TextField } from '@/components/TextField';
import {
  REPORT_MAX,
  REPORT_MESSAGES,
  REPORT_REASONS,
  reportProblem,
  type ReportType,
} from '@/core';
import { sendReport } from '@/session/reports';
import { colors, font, fonts, spacing } from '@/theme';

interface Props {
  itemId: string;
  imageId: string | null;
  onClose: () => void;
}

/** «Reportar un problema» de una especie: motivo, comentario y envío a los revisores. */
export function ReportSheet({ itemId, imageId, onClose }: Props) {
  const [type, setType] = useState<ReportType>('wrong_photo');
  const [message, setMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  const send = async () => {
    const problem = reportProblem({ type, message });
    if (problem) return setError(problem);
    setBusy(true);
    setError(null);
    const result = await sendReport({ itemId, imageId, type, message });
    setBusy(false);
    if (result === 'ok') setSent(true);
    else setError(REPORT_MESSAGES[result]);
  };

  if (sent) {
    return (
      <BottomSheet label="Aviso enviado" onClose={onClose}>
        <PageIntro
          align="center"
          badge={<IconTile icon="check" tone="correct" size={64} tilted />}
          tone="correct"
          eyebrow="Aviso enviado"
          title="¡Gracias por avisar!"
          text="Un revisor lo mirará y, si hace falta, corregirá la ficha para todos."
        />
        <Button label="Cerrar" onPress={onClose} />
      </BottomSheet>
    );
  }

  return (
    <BottomSheet label="Reportar un problema" onClose={onClose} closable={!busy}>
      <View style={styles.head}>
        <Text style={styles.title} {...heading(2)}>
          Reportar un problema
        </Text>
        <Text style={styles.lead}>Ayúdanos a mantener el temario preciso.</Text>
      </View>
      <View style={styles.reasons} accessibilityRole="radiogroup" accessibilityLabel="Motivo">
        {REPORT_REASONS.map((reason) => (
          <ChoiceCard
            key={reason.type}
            title={reason.label}
            selected={type === reason.type}
            onPress={() => {
              setType(reason.type);
              setError(null);
            }}
          />
        ))}
      </View>
      <TextField
        label={type === 'other' ? 'Qué has visto' : 'Comentario (opcional)'}
        placeholder="Por ejemplo: en la foto sale otra especie"
        value={message}
        onChange={(text) => {
          setMessage(text);
          setError(null);
        }}
        maxLength={REPORT_MAX}
        editable={!busy}
        error={error}
        multiline
      />
      <Button label={busy ? 'Enviando…' : 'Enviar aviso'} onPress={send} disabled={busy} />
      <Button label="Cancelar" variant="text" onPress={onClose} disabled={busy} />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  head: { gap: spacing.xs },
  title: { fontFamily: fonts.titleBold, fontSize: font.title, color: colors.text },
  lead: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  reasons: { gap: spacing.sm },
});
