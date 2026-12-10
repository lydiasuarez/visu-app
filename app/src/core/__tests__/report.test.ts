import { describe, expect, it } from 'vitest';

import { REPORT_MAX, REPORT_REASONS, reportProblem, reportResult, reportRow } from '../report';

describe('reportar un problema', () => {
  it('ofrece los mismos tipos que admite la base de datos', () => {
    expect(REPORT_REASONS.map((r) => r.type)).toEqual(['wrong_photo', 'wrong_name', 'other']);
  });

  it('en «Otro» hay que escribir qué pasa; en los demás el comentario es opcional', () => {
    expect(reportProblem({ type: 'wrong_photo', message: '' })).toBeNull();
    expect(reportProblem({ type: 'other', message: '   ' })).toMatch(/Cuéntanos/);
    expect(reportProblem({ type: 'other', message: 'La foto está girada' })).toBeNull();
    expect(reportProblem({ type: 'wrong_name', message: 'x'.repeat(REPORT_MAX + 1) })).toMatch(
      /1000 caracteres/,
    );
  });

  it('la fila lleva la especie, la foto, el motivo y el texto sin espacios de más', () => {
    expect(
      reportRow({ itemId: 'a', imageId: 'img-1', type: 'other', message: '  borrosa \n' }),
    ).toEqual({ item_id: 'a', image_id: 'img-1', type: 'other', message: 'borrosa' });
  });

  it('distingue el cupo diario y la falta de conexión', () => {
    expect(reportResult(null)).toBe('ok');
    expect(reportResult('54000')).toBe('limit');
    expect(reportResult('offline')).toBe('offline');
    expect(reportResult('')).toBe('offline');
    expect(reportResult('23503')).toBe('error');
  });
});
