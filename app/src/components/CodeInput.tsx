import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { border, colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

interface Props {
  value: string;
  onChange: (text: string) => void;
  length: number;
  label: string;
  error?: string | null;
  editable?: boolean;
  onSubmit?: () => void;
}

/**
 * Código de N cifras en casillas «_ _ _ _ _ _». Debajo hay un único campo de
 * texto invisible que ocupa todas las casillas: así se puede pegar y el móvil
 * puede rellenarlo solo con el código del email o del SMS (one-time-code).
 */
export function CodeInput({ value, onChange, length, label, error, editable, onSubmit }: Props) {
  const [focused, setFocused] = useState(false);
  const digits = Array.from({ length }, (_, i) => value[i] ?? '');
  const current = Math.min(value.length, length - 1);

  return (
    <View style={styles.field}>
      <Text style={styles.label} aria-hidden>
        {label}
      </Text>
      <View style={styles.row}>
        {digits.map((digit, i) => (
          <View
            key={i}
            aria-hidden
            style={[
              styles.cell,
              focused && i === current && styles.cellActive,
              error && styles.cellError,
            ]}
          >
            <Text style={[styles.digit, !digit && styles.empty]}>{digit || '_'}</Text>
          </View>
        ))}
        <TextInput
          value={value}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmit}
          editable={editable}
          inputMode="numeric"
          keyboardType="number-pad"
          autoComplete="one-time-code"
          textContentType="oneTimeCode"
          returnKeyType="go"
          autoFocus
          accessibilityLabel={label}
          aria-invalid={Boolean(error)}
          caretHidden
          selectionColor="transparent"
          style={styles.input}
        />
      </View>
      {error ? (
        <Text style={styles.error} role="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const CELL_HEIGHT = touchMin + spacing.md;

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.text },
  row: { flexDirection: 'row', gap: spacing.sm },
  cell: {
    flex: 1,
    height: CELL_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: border.regular,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(3),
  },
  cellActive: { borderColor: colors.primary },
  cellError: { borderColor: colors.wrongBorder },
  digit: { fontFamily: fonts.titleBold, fontSize: font.heading, color: colors.text },
  empty: { color: colors.textMuted },
  // Encima de las casillas y transparente: recibe toques, teclado, pegado y autorrelleno.
  input: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    color: 'transparent',
    backgroundColor: 'transparent',
    fontSize: font.heading,
    opacity: 0.01,
  },
  error: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.wrong },
});
