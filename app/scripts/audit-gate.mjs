#!/usr/bin/env node
// SE-6 (REQ-806): run `npm audit --omit=dev` for app/, app/frontend and the app shell web package; fail on any high or critical advisory.
// Usage: node scripts/audit-gate.mjs [--level high|critical] [dir ...]   (needs network to the public registry; changes no dependency)
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const DEFAULT_DIRS = [APP, path.join(APP, 'frontend'), path.join(APP, 'agent', 'agent', 'app_shell', 'web')];
export const ALLOW_FILE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'audit-allowlist.json');
const RANK = { info: 0, low: 1, moderate: 2, high: 3, critical: 4 };

// Dated allow-list: [{ id (GHSA), package, reason, added, revisitBy }] (YYYY-MM-DD). Entries past revisitBy fail the gate.
export function loadAllow(file = ALLOW_FILE) { return JSON.parse(fs.readFileSync(file, 'utf8')).entries || []; }
export function expiredEntries(allow, now = new Date()) { const day = now.toISOString().slice(0, 10); return allow.filter((e) => !e.revisitBy || e.revisitBy < day); }

// Root advisory ids behind a vulnerability (follows package-name `via` links); [] when any root has no advisory id.
function roots(found, name, seen = new Set()) {
  if (seen.has(name)) return [];
  seen.add(name);
  const out = [];
  for (const x of (found[name] && found[name].via) || []) {
    if (typeof x === 'string') { const r = roots(found, x, new Set(seen)); if (!found[x] || !r.length) return []; out.push(...r); }
    else if (x.url) out.push({ id: x.url.split('/').pop(), package: x.name });
    else return [];
  }
  return out;
}

// `npm audit --json` text -> { counts, blocking: [{ name, severity, via }], error }; advisories listed in `allow` do not block.
export function readReport(text, level = 'high', allow = []) {
  let data;
  try { data = JSON.parse(text); } catch { return { counts: {}, blocking: [], error: 'npm audit printed no JSON' }; }
  if (data.error) return { counts: {}, blocking: [], error: String(data.error.summary || data.error.code || 'npm audit failed') };
  const found = data.vulnerabilities || {};
  const allowed = (name) => { const r = roots(found, name); return r.length > 0 && r.every((a) => allow.some((e) => e.id === a.id && e.package === a.package)); };
  const blocking = Object.entries(found).filter(([name, v]) => (RANK[v.severity] ?? 0) >= RANK[level] && !allowed(name))
    .map(([name, v]) => ({ name, severity: v.severity, via: (v.via || []).map((x) => (typeof x === 'string' ? x : x.title || x.name)).filter(Boolean).slice(0, 3) }));
  return { counts: (data.metadata && data.metadata.vulnerabilities) || {}, blocking, error: '' };
}

export function runAudit(dir) {
  const run = spawnSync('npm', ['audit', '--omit=dev', '--json'], { cwd: dir, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  return run.error ? JSON.stringify({ error: { summary: String(run.error.message) } }) : run.stdout;
}

// A directory fails on a high or critical advisory, and also when the audit itself could not run (a silent pass is not a pass).
export function gate(dirs, level = 'high', audit = runAudit, allow = loadAllow(), now = new Date()) {
  const results = dirs.map((dir) => ({ dir, ...readReport(audit(dir), level, allow) }));
  const expired = expiredEntries(allow, now);
  return { ok: !expired.length && results.every((r) => !r.error && !r.blocking.length), results, expired };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--level');
  const level = at >= 0 ? args.splice(at, 2)[1] : 'high';
  if (!(level in RANK)) { console.error(`unknown level ${level}`); process.exit(2); }
  const { ok, results, expired } = gate(args.length ? args.map((d) => path.resolve(d)) : DEFAULT_DIRS, level);
  for (const r of results) {
    console.log(`${path.relative(APP, r.dir) || '.'}: ${r.error ? `ERROR ${r.error}` : JSON.stringify(r.counts)}`);
    for (const b of r.blocking) console.log(`  ${b.severity} ${b.name}: ${b.via.join('; ')}`);
  }
  for (const e of expired) console.log(`  EXPIRED allow-list entry ${e.id} (${e.package}), revisit by ${e.revisitBy}`);
  console.log(ok ? `audit gate passed (no ${level} or worse)` : 'audit gate FAILED');
  process.exit(ok ? 0 : 1);
}
