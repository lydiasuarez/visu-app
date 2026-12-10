/** Incidencias que envía el usuario (las atiende un revisor). */
import { reportResult, reportRow, type ReportDraft, type ReportResult } from '@/core';

import { insertReport } from './remote';

/** Envía el aviso a la base de datos. Necesita conexión (no se guarda para luego). */
export async function sendReport(draft: ReportDraft): Promise<ReportResult> {
  return reportResult(await insertReport(reportRow(draft)));
}
