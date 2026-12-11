/**
 * Demo antes de registrarse: una práctica corta, fácil y que no se guarda en
 * ningún sitio, para ver cómo funciona la app antes de crear la cuenta.
 * Aún sin comunidad elegida, salen especies de todas.
 */
import { isPracticable } from './catalog';
import { defaultRng } from './rng';
import { buildSession } from './session';
import type { Catalog, ChoiceQuestion, Rng } from './types';

/** Preguntas de la demo: pocas, para que se vea entera en un minuto. */
export const DEMO_SIZE = 5;

export interface DemoSession {
  /** Comunidades de donde salen las especies (todas): también para «repetir fallos». */
  regionIds: string[];
  questions: ChoiceQuestion[];
}

export function buildDemoSession(catalog: Catalog, rng: Rng = defaultRng): DemoSession {
  const regionIds = [...new Set(catalog.items.filter(isPracticable).flatMap((i) => i.regions))].sort();
  const questions = buildSession(catalog, { regionIds, level: 1, size: DEMO_SIZE }, rng).filter(
    (q): q is ChoiceQuestion => q.kind === 'choice',
  );
  return { regionIds, questions };
}
