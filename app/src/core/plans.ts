/**
 * Planes de suscripción previstos (aún no se cobra nada: durante la beta todo
 * está abierto). Precios en céntimos para no arrastrar errores de coma flotante.
 */
export type BillingPeriod = 'monthly' | 'annual';

export interface PlanPrices {
  /** Precio de un mes en el plan mensual. */
  monthlyCents: number;
  /** Precio de un año completo en el plan anual. */
  annualCents: number;
}

export const PLAN_PRICES: PlanPrices = { monthlyCents: 699, annualCents: 4788 };

/** Días de prueba gratuita previstos. */
export const TRIAL_DAYS = 7;

/** 399 → "3,99 €" (formato español, sin depender de Intl). */
export function formatEuros(cents: number): string {
  const rounded = Math.round(cents);
  const euros = Math.floor(rounded / 100);
  const rest = String(rounded % 100).padStart(2, '0');
  const thousands = String(euros).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${thousands},${rest} €`;
}

/** Ahorro del plan anual frente a pagar doce meses sueltos, en % redondeado hacia abajo. */
export function annualSavingsPercent(prices: PlanPrices = PLAN_PRICES): number {
  const fullYear = prices.monthlyCents * 12;
  if (fullYear <= 0 || prices.annualCents >= fullYear) return 0;
  return Math.floor(((fullYear - prices.annualCents) / fullYear) * 100);
}

export interface PlanSummary {
  /** "Plan anual" */
  name: string;
  /** Precio equivalente por mes: "3,99 €". */
  perMonth: string;
  /** Cómo se cobra: "47,88 € facturados una vez al año". */
  billing: string;
  /** Lo que se pagaría tras la prueba: "47,88 € al año". */
  afterTrial: string;
}

/** Textos de la tarjeta de precio para cada periodo de facturación. */
export function planSummary(period: BillingPeriod, prices: PlanPrices = PLAN_PRICES): PlanSummary {
  if (period === 'annual') {
    const year = formatEuros(prices.annualCents);
    return {
      name: 'Plan anual',
      perMonth: formatEuros(prices.annualCents / 12),
      billing: `${year} facturados una vez al año`,
      afterTrial: `${year} al año`,
    };
  }
  const month = formatEuros(prices.monthlyCents);
  return {
    name: 'Plan mensual',
    perMonth: month,
    billing: 'Facturación mensual, cancela cuando quieras',
    afterTrial: `${month} al mes`,
  };
}
