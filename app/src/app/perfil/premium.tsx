import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button } from '@/components/Button';
import { Chip } from '@/components/Chip';
import { showMessage } from '@/components/dialogs';
import { Icon, type IconName } from '@/components/Icon';
import { Screen } from '@/components/Screen';
import { SegmentedControl } from '@/components/SegmentedControl';
import { annualSavingsPercent, planSummary, TRIAL_DAYS, type BillingPeriod } from '@/core/plans';
import { IconBadge } from '@/features/perfil/IconBadge';
import { colors, font, fonts, lineHeight, overline, radius, solidShadow, spacing } from '@/theme';

const BENEFITS: { icon: IconName; title: string; text: string; soon?: boolean }[] = [
  { icon: 'study', title: 'Atlas completo', text: 'Todas las fichas y fotografías.' },
  {
    icon: 'target',
    title: 'Todos los niveles',
    text: 'Desde reconocer hasta responder sin pistas.',
  },
  { icon: 'clock', title: 'Práctica ilimitada', text: 'Crea todas las sesiones que necesites.' },
  {
    icon: 'spark',
    title: 'Repasos inteligentes',
    text: 'Prioriza tus fallos y lo que tienes pendiente.',
    soon: true,
  },
];

const SOON_MESSAGE = 'Las suscripciones llegarán pronto. Mientras tanto, todo está abierto.';

const back = () => (router.canGoBack() ? router.back() : router.replace('/perfil'));

/** Qué incluirá Premium. Solo informativa: durante la beta no se cobra nada. */
export default function PremiumScreen() {
  const [period, setPeriod] = useState<BillingPeriod>('annual');
  const plan = planSummary(period);
  const savings = annualSavingsPercent();

  return (
    <Screen title="VISU Premium" onBack={back}>
      <View style={styles.hero}>
        <IconBadge icon="crown" size={64} tilted />
        <Text style={styles.eyebrow}>Aprende sin límites</Text>
        <Text style={styles.title} accessibilityRole="header">
          Todo VISU, a tu ritmo
        </Text>
        <Text style={styles.lead}>
          Desbloquea el atlas completo y practica hasta escribir cada respuesta sin ayuda.
        </Text>
      </View>

      <View style={styles.beta}>
        <Icon name="check" color={colors.primaryInk} />
        <Text style={styles.betaText}>
          Durante la beta todo está abierto y es gratis. Aún no se cobra nada.
        </Text>
      </View>

      <View style={styles.benefits}>
        {BENEFITS.map((b) => (
          <View key={b.title} style={styles.benefit}>
            <IconBadge icon={b.icon} />
            <View style={styles.benefitText}>
              <Text style={styles.benefitTitle}>{b.title}</Text>
              <Text style={styles.small}>{b.text}</Text>
              {b.soon && <Chip label="Próximamente" tone="warm" />}
            </View>
          </View>
        ))}
      </View>

      <SegmentedControl
        label="Periodo de facturación"
        options={[
          { value: 'monthly', label: 'Mensual' },
          { value: 'annual', label: savings > 0 ? `Anual · −${savings} %` : 'Anual' },
        ]}
        value={period}
        onChange={setPeriod}
      />

      <View style={styles.price}>
        <View style={styles.priceText}>
          <Text style={styles.eyebrow}>{plan.name}</Text>
          <Text style={styles.priceLine}>
            <Text style={styles.priceAmount}>{plan.perMonth}</Text> / mes
          </Text>
          <Text style={styles.small}>{plan.billing}</Text>
        </View>
        <View style={styles.priceCheck}>
          <Icon name="check" size={20} color={colors.primaryText} />
        </View>
      </View>

      <Button
        label={`Probar ${TRIAL_DAYS} días gratis`}
        onPress={() => showMessage('Próximamente', SOON_MESSAGE)}
      />
      <Text style={styles.note}>
        Precio previsto: después, {plan.afterTrial}. Cancela cuando quieras.
      </Text>
      <Button
        label="Restaurar compra"
        variant="link"
        onPress={() =>
          showMessage('Nada que restaurar', 'Durante la beta no hay compras: todo está abierto.')
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md },
  eyebrow: { ...overline, color: colors.primaryInk },
  title: {
    fontFamily: fonts.titleBold,
    fontSize: font.hero,
    color: colors.text,
    textAlign: 'center',
  },
  lead: {
    fontFamily: fonts.body,
    fontSize: font.body,
    lineHeight: lineHeight.body,
    color: colors.textMuted,
    textAlign: 'center',
  },
  beta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primarySoft,
  },
  betaText: { flex: 1, fontFamily: fonts.bodyBold, fontSize: font.body, color: colors.primaryInk },
  benefits: { gap: spacing.sm },
  benefit: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  benefitText: { flex: 1, gap: 2 },
  benefitTitle: { fontFamily: fonts.title, fontSize: font.body, color: colors.text },
  small: { fontFamily: fonts.body, fontSize: font.small, color: colors.textMuted },
  price: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.xl,
    borderWidth: 2,
    borderColor: colors.primaryBorder,
    backgroundColor: colors.primarySoft,
    ...solidShadow(4, colors.primaryBorder),
  },
  priceText: { flex: 1, gap: 2 },
  priceLine: { fontFamily: fonts.body, fontSize: font.body, color: colors.text },
  priceAmount: { fontFamily: fonts.titleBold, fontSize: font.title },
  priceCheck: {
    width: spacing.xxl,
    height: spacing.xxl,
    borderRadius: radius.md,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  note: {
    fontFamily: fonts.body,
    fontSize: font.small,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
