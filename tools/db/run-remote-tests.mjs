#!/usr/bin/env node
// Pasa las pruebas pgTAP de supabase/tests/database/ contra el proyecto real
// enlazado (sin Docker), con `supabase db query --remote`.
//
// Nada se queda guardado: cada prueba termina lanzando un error a propósito
// con el recuento (planeadas / ejecutadas / fallidas), y ese error deshace la
// transacción entera, pase lo que pase.
//
//   SUPABASE_ACCESS_TOKEN=sbp_… node tools/db/run-remote-tests.mjs
// (pide confirmación a la persona antes: toca el proyecto de producción)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const testsDir = join(root, 'supabase', 'tests', 'database');
const cli = join(here, 'node_modules', '.bin', 'supabase');
const work = mkdtempSync(join(tmpdir(), 'visu-remote-tests-'));

const ENDING = 'select * from finish();\nrollback;';
const REPORT = `reset role;
do $$
begin
  raise exception 'TAP-RESULTADOS planeadas=% ejecutadas=% fallidas=%',
    (select value from __tcache__ where label = 'plan' limit 1),
    (select last_value from __tresults___numb_seq),
    coalesce((select value from __tcache__ where label = 'failed' limit 1), 0);
end $$;
`;

let allPassed = true;
for (const name of readdirSync(testsDir).filter((n) => n.endsWith('.test.sql')).sort()) {
  const sql = readFileSync(join(testsDir, name), 'utf8').trimEnd();
  if (!sql.endsWith(ENDING)) throw new Error(`${name} debe terminar en "${ENDING}"`);
  const file = join(work, name);
  writeFileSync(file, sql.slice(0, -ENDING.length) + REPORT);

  let output = '';
  try {
    output = execFileSync(cli, ['db', 'query', '--remote', '--yes', '-f', file], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (error) {
    output = `${error.stdout ?? ''}${error.stderr ?? ''}`;
  }
  const match = /TAP-RESULTADOS planeadas=(\d+) ejecutadas=(\d+) fallidas=(\d+)/.exec(output);
  const passed = match !== null && match[1] === match[2] && match[3] === '0';
  allPassed &&= passed;
  const detail = match ? `${match[2]}/${match[1]}, fallidas ${match[3]}` : 'error antes de terminar';
  console.log(`${passed ? '✓' : '✗'} ${name} (${detail})`);
  if (!match) console.log(`    ${(/ERROR:[^"\\]*/.exec(output) ?? [output.slice(-300)])[0]}`);
}

console.log(allPassed ? '\nTodas pasan en el proyecto real.' : '\nHay pruebas que fallan.');
process.exit(allPassed ? 0 : 1);
