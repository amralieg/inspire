#!/usr/bin/env node
// SE-6 (REQ-806): run `npm audit --omit=dev` for app/, app/frontend and the app shell web package; fail on any high or critical advisory.
// Usage: node scripts/audit-gate.mjs [--level high|critical] [dir ...]   (needs network to the public registry; changes no dependency)
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_DIRS = [APP, path.join(APP, 'frontend'), path.join(APP, 'agent', 'agent', 'app_shell', 'web')];
const RANK = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };

// `npm audit --json` text -> { counts, blocking: [{ name, severity, via }], error }
export function readReport(text, level = 'high') {
  let data;
  try { data = JSON.parse(text); } catch { return { counts: {}, blocking: [], error: 'npm audit printed no JSON' }; }
  if (data.error) return { counts: {}, blocking: [], error: String(data.error.summary || data.error.code || 'npm audit failed') };
  const found = data.vulnerabilities || {};
  const blocking = Object.entries(found).filter(([, v]) => (RANK[v.severity] ?? 0) >= RANK[level])
    .map(([name, v]) => ({ name, severity: v.severity, via: (v.via || []).map((x) => (typeof x === 'string' ? x : x.title || x.name)).filter(Boolean).slice(0, 3) }));
  return { counts: (data.metadata && data.metadata.vulnerabilities) || {}, blocking, error: '' };
}

export function runAudit(dir) {
  const run = spawnSync('npm', ['audit', '--omit=dev', '--json'], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return run.error ? JSON.stringify({ error: { summary: String(run.error.message) } }) : run.stdout;
}

// A directory fails on a high or critical advisory, and also when the audit itself could not run (a silent pass is not a pass).
export function gate(dirs, level = 'high', audit = runAudit) {
  const results = dirs.map((dir) => ({ dir, ...readReport(audit(dir), level) }));
  return { ok: results.every((r) => !r.error && !r.blocking.length), results };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--level');
  const level = at >= 0 ? args.splice(at, 2)[1] : 'high';
  if (!(level in RANK)) { console.error(`unknown level ${level}`); process.exit(2); }
  const { ok, results } = gate(args.length ? args.map((d) => path.resolve(d)) : DEFAULT_DIRS, level);
  for (const r of results) {
    console.log(`${path.relative(APP, r.dir) || '.'}: ${r.error ? `ERROR ${r.error}` : JSON.stringify(r.counts)}`);
    for (const b of r.blocking) console.log(`  ${b.severity} ${b.name}: ${b.via.join('; ')}`);
  }
  console.log(ok ? `audit gate passed (no ${level} or worse)` : 'audit gate FAILED');
  process.exit(ok ? 0 : 1);
}
