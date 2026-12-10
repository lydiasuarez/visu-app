import type { ReactNode } from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { border, colors, font, fonts, radius, solidShadow, spacing, touchMin } from '@/theme';

type InputProps = Pick<
  TextInputProps,
  | 'placeholder'
  | 'keyboardType'
  | 'autoComplete'
  | 'textContentType'
  | 'inputMode'
  | 'maxLength'
  | 'returnKeyType'
  | 'onSubmitEditing'
  | 'autoFocus'
  | 'editable'
>;

interface Props extends InputProps {
  value: string;
  onChange: (text: string) => void;
  /** Etiqueta visible encima; sin ella, `placeholder` hace de nombre accesible. */
  label?: string;
  /** Error bajo el campo (también lo anuncia el lector de pantalla). */
  error?: string | null;
  /** Icono a la izquierda y botón a la derecha (buscador). */
  leading?: ReactNode;
  trailing?: ReactNode;
  /** Letras grandes y espaciadas (código de 6 cifras). */
  large?: boolean;
  /** Varias líneas (comentarios). */
  multiline?: boolean;
}

/** Campo de texto del diseño: caja blanca con borde y sombra sólida. */
export function TextField({
  value,
  onChange,
  label,
  error,
  leading,
  trailing,
  large = false,
  multiline = false,
  ...input
}: Props) {
  const name = label ?? input.placeholder;
  return (
    <View style={styles.field}>
      {label && (
        <Text style={styles.label} aria-hidden>
          {label}
        </Text>
      )}
      <View style={[styles.box, !leading && styles.boxPlain, error && styles.boxError]}>
        {leading}
        <TextInput
          {...input}
          value={value}
          onChangeText={onChange}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel={name}
          aria-invalid={Boolean(error)}
          autoCorrect={false}
          autoCapitalize={multiline ? 'sentences' : 'none'}
          multiline={multiline}
          textAlignVertical={multiline ? 'top' : undefined}
          style={[styles.input, large && styles.large, multiline && styles.multiline]}
        />
        {trailing}
      </View>
      {error ? (
        <Text style={styles.error} role="alert">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: spacing.xs },
  label: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.text },
  box: {
    minHeight: touchMin + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    borderRadius: radius.lg,
    borderWidth: border.regular,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    ...solidShadow(3),
  },
  boxPlain: { paddingRight: spacing.md },
  boxError: { borderColor: colors.wrongBorder },
  input: {
    flex: 1,
    minHeight: touchMin,
    fontFamily: fonts.body,
    fontSize: font.body,
    color: colors.text,
  },
  multiline: { minHeight: touchMin * 2, paddingVertical: spacing.sm },
  large: { fontFamily: fonts.titleBold, fontSize: font.heading, letterSpacing: 8 },
  error: { fontFamily: fonts.bodyBold, fontSize: font.small, color: colors.wrong },
});
