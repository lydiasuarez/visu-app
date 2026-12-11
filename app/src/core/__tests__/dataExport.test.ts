import { describe, expect, it } from 'vitest';

import {
  buildDataExport,
  DATA_EXPORT_FORMAT,
  dataExportFileName,
  dataExportNotice,
} from '../dataExport';

const account = { id: 'u1', email: 'ana@example.com' };
const raw = {
  userId: 'u1',
  regions: ['andalucia'],
  sessions: [{ id: 's1', answers: [{ position: 0, correct: true }] }],
  reports: [],
};

describe('dataExportFileName', () => {
  it('lleva la fecha local con ceros', () => {
    expect(dataExportFileName(new Date(2027, 0, 5, 23, 59))).toBe('visu-mis-datos-2027-01-05.json');
  });
});

describe('buildDataExport', () => {
  it('añade el email y el formato a lo que da la base de datos', () => {
    const file = buildDataExport(raw, account, new Date(2026, 11, 11));
    expect(file?.fileName).toBe('visu-mis-datos-2026-12-11.json');
    expect(JSON.parse(file!.text)).toEqual({
      app: 'VISU',
      format: DATA_EXPORT_FORMAT,
      email: 'ana@example.com',
      ...raw,
    });
  });

  it('es legible (con sangría)', () => {
    expect(buildDataExport(raw, account)?.text).toContain('\n  "email": "ana@example.com"');
  });

  it('no da nada si la descarga es de otra cuenta', () => {
    expect(buildDataExport({ ...raw, userId: 'otra' }, account)).toBeNull();
  });

  it('no da nada si la respuesta no vale (sin cuenta, rota…)', () => {
    for (const bad of [null, undefined, 'texto', 3, [raw], {}]) {
      expect(buildDataExport(bad, account)).toBeNull();
    }
  });

  it('sin email también sirve', () => {
    expect(JSON.parse(buildDataExport(raw, { id: 'u1', email: null })!.text).email).toBeNull();
  });
});

describe('aviso de sesiones sin subir', () => {
  it('sin pendientes no avisa', () => {
    expect(dataExportNotice(0)).toBeNull();
  });

  it('concuerda en singular y plural', () => {
    expect(dataExportNotice(1)).toMatch(/^Falta 1 sesión .* no va en el archivo/);
    expect(dataExportNotice(3)).toMatch(/^Faltan 3 sesiones .* no van en el archivo/);
  });
});
