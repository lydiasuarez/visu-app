import { describe, expect, it } from 'vitest';

import { annualSavingsPercent, formatEuros, planSummary } from '@/core/plans';

describe('formatEuros', () => {
  it('usa coma decimal, dos decimales y punto de miles', () => {
    expect(formatEuros(399)).toBe('3,99 €');
    expect(formatEuros(500)).toBe('5,00 €');
    expect(formatEuros(5)).toBe('0,05 €');
    expect(formatEuros(123456)).toBe('1.234,56 €');
  });

  it('redondea fracciones de céntimo', () => {
    expect(formatEuros(4999 / 12)).toBe('4,17 €');
  });
});

describe('annualSavingsPercent', () => {
  it('calcula el ahorro del anual frente a doce mensualidades, sin redondear al alza', () => {
    // 6,99 × 12 = 83,88 €; 47,88 € ahorra un 42,9 %.
    expect(annualSavingsPercent({ monthlyCents: 699, annualCents: 4788 })).toBe(42);
  });

  it('es 0 si el anual no sale más barato', () => {
    expect(annualSavingsPercent({ monthlyCents: 100, annualCents: 1200 })).toBe(0);
    expect(annualSavingsPercent({ monthlyCents: 100, annualCents: 1500 })).toBe(0);
  });
});

describe('planSummary', () => {
  const prices = { monthlyCents: 699, annualCents: 4788 };

  it('el anual muestra el precio equivalente por mes y lo que se factura al año', () => {
    expect(planSummary('annual', prices)).toEqual({
      name: 'Plan anual',
      perMonth: '3,99 €',
      billing: '47,88 € facturados una vez al año',
      afterTrial: '47,88 € al año',
    });
  });

  it('el mensual muestra la mensualidad', () => {
    const s = planSummary('monthly', prices);
    expect(s.perMonth).toBe('6,99 €');
    expect(s.afterTrial).toBe('6,99 € al mes');
  });
});
