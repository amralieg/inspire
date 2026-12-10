// REQ-594j: runs the product's own scripts/value_persona_grade.mjs ONCE (every fixture) as a child process on serverless.
// Read only: lists serving endpoints and POSTs invocations. The walk SP token goes to the child through the environment only and is never printed.
// Args: --src <workspace dir holding scripts/value_persona_grade.mjs, scripts/value_persona_fixtures, backend/lib/modelRoster.js>
import { spawnSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { args } from './walklib.mjs';
const a = args(); const out = a.out; mkdirSync(out, { recursive: true });
const tok = process.env.WALK_TOKEN || '';
const r = spawnSync('node', [`${a.src}/scripts/value_persona_grade.mjs`], { env: { ...process.env, DATABRICKS_HOST: process.env.WALK_HOST, DATABRICKS_TOKEN: tok }, encoding: 'utf8', timeout: 900000 });
const scrub = (s) => String(s || '').split(tok).join('***');
const text = `exit=${r.status}\n--stdout\n${scrub(r.stdout)}\n--stderr\n${scrub(r.stderr)}`;
writeFileSync(`${out}/persona_grade.txt`, text); console.log(text.slice(0, 4000));
writeFileSync(`${out}/results.json`, JSON.stringify({ walk: 'cujc_ledgerval_persona', rows: [{ id: 'P594j_grade', rag: r.status === 0 ? 'PASS' : 'AMBER', exit: r.status }] }));
process.exit(0);
