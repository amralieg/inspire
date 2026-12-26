import http from 'node:http';
import https from 'node:https';
import cp from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';

const RAW_FETCH = globalThis.fetch;
const RUNS = new WeakMap();
const SNAPSHOTS = new WeakMap();
const PRIVILEGE = /^[A-Z][A-Z_ ]*$/;
const quote = (name) => '`' + String(name).replace(/`/g, '``') + '`';
export const quoteKey = (key) => String(key).split('.').map(quote).join('.');

export const issuesGrant = (statement) => /\bGRANT\b/i.test(String(statement));
export const issuesDynamicSql = (statement) => /\bIMMEDIATE\b/i.test(String(statement));
const FORBIDDEN_PATH = /\/unity-catalog\/(permissions|[^?]*grant)/i;
const pathOf = (url) => { let u = String(url ?? ''); for (let i = 0; i < 3; i++) { try { u = decodeURIComponent(u); } catch { break; } } return u.replace(/\/+/g, '/'); };
const refuseRequest = (url, method = 'GET', body = '') => {
  const p = pathOf(url);
  if (/\/sql\/statements/i.test(p)) throw new Error(`walk refuses ${p}: SQL goes through walkSqlExecutor`);
  if (FORBIDDEN_PATH.test(p) && String(method).toUpperCase() !== 'GET') throw new Error(`walk refuses ${method} ${p}: walks never change permissions`);
  if (issuesGrant(body) && /\/api\/2\.\d/i.test(p)) throw new Error(`walk refuses a GRANT body to ${p}`);
};
const guardedFetch = async (input, init = {}) => {
  const url = typeof input === 'object' && input && 'url' in input ? input.url : input;
  refuseRequest(url, init.method || input?.method || 'GET', typeof init.body === 'string' ? init.body : '');
  return RAW_FETCH(input, init);
};
const urlOfArgs = (args) => {
  const [a, b] = args; const o = typeof a === 'object' && !(a instanceof URL) ? a : (typeof b === 'object' && b ? b : {});
  return { url: typeof a === 'string' || a instanceof URL ? String(a) + (o.path || '') : (o.path || ''), method: o.method || 'GET' };
};
for (const mod of [http, https]) for (const name of ['request', 'get']) {
  const raw = mod[name];
  mod[name] = (...args) => { const { url, method } = urlOfArgs(args); refuseRequest(url, name === 'get' ? 'GET' : method); return raw.apply(mod, args); };
}
for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) {
  const raw = cp[name];
  cp[name] = (...args) => {
    const text = args.filter((x) => typeof x === 'string' || Array.isArray(x)).flat().join(' ');
    if (/\/sql\/statements|\/unity-catalog\/permissions|\bGRANT\b|\bIMMEDIATE\b/i.test(text)) throw new Error(`walk refuses child process: ${text.slice(0, 80)}`);
    return raw.apply(cp, args);
  };
}
globalThis.fetch = guardedFetch;
syncBuiltinESMExports();

export function walkSqlExecutor({ warehouse, host = process.env.WALK_HOST, token = process.env.WALK_TOKEN } = {}) {
  const run = async (statement) => {
    const base = String(host || '').replace(/\/$/, '');
    const r = await RAW_FETCH(`${base}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ warehouse_id: warehouse, statement, wait_timeout: '50s' }) });
    const j = await r.json().catch(() => ({}));
    return { state: j.status?.state || `http ${r.status}`, rows: j.result?.data_array || [], error: (j.status?.error?.message || j.message || '').slice(0, 300) };
  };
  const sql = async (statement) => {
    if (issuesGrant(statement)) throw new Error(`walk SQL refuses GRANT: ${String(statement).slice(0, 60)}`);
    if (issuesDynamicSql(statement)) throw new Error(`walk SQL refuses EXECUTE IMMEDIATE: ${String(statement).slice(0, 60)}`);
    return run(statement);
  };
  RUNS.set(sql, run);
  return Object.freeze({ sql });
}

export async function snapshotGrants(sql, principal, securables) {
  const out = [];
  for (const securable of securables) {
    const r = await sql(`SHOW GRANTS ${quote(principal)} ON ${securable}`);
    if (r.state !== 'SUCCEEDED') throw new Error(`SHOW GRANTS ${securable}: ${r.state} ${r.error}`);
    for (const [who, privilege, type, key] of r.rows) {
      if (who === principal && !out.some((s) => s.privilege === privilege && s.securable === `${type} ${key}`)) out.push(Object.freeze({ principal, privilege, securable: `${type} ${key}` }));
    }
  }
  Object.freeze(out);
  if (RUNS.has(sql)) SNAPSHOTS.set(out, sql);
  return out;
}

export function checkSnapshotGrant(snapshot, exec, w, principal) {
  if (!SNAPSHOTS.has(snapshot) || SNAPSHOTS.get(snapshot) !== exec?.sql) throw new Error('restoreGrants refuses a snapshot snapshotGrants did not take through this executor');
  if (w.principal !== principal) throw new Error(`restoreGrants refuses principal ${w.principal}`);
  if (!snapshot.some((s) => s.principal === w.principal && s.privilege === w.privilege && s.securable === w.securable)) throw new Error(`restoreGrants refuses ${w.privilege} on ${w.securable}: not in the snapshot`);
  if (!PRIVILEGE.test(w.privilege)) throw new Error(`restoreGrants refuses privilege ${w.privilege}`);
}

export async function issueSnapshotGrant(snapshot, exec, w, principal) {
  checkSnapshotGrant(snapshot, exec, w, principal);
  const [type, ...key] = w.securable.split(' ');
  return RUNS.get(exec.sql)(`GRANT ${w.privilege} ON ${type} ${quoteKey(key.join(' '))} TO ${quote(w.principal)}`);
}
