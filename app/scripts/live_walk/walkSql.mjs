import http from 'node:http';
import https from 'node:https';
import cp from 'node:child_process';
import { createHash } from 'node:crypto';
import { basename } from 'node:path';
import { syncBuiltinESMExports, registerHooks } from 'node:module';

const SELF = import.meta.url;
const RAW_FETCH = globalThis.fetch;
const RUNS = new WeakMap();
const SNAPSHOTS = new WeakMap();
const PRIVILEGE = /^[A-Z][A-Z_ ]*$/;
const WALK_HOST = (() => { try { return new URL(process.env.WALK_HOST).origin; } catch { return null; } })();
const quote = (name) => '`' + String(name).replace(/`/g, '``') + '`';
export const quoteKey = (key) => String(key).split('.').map(quote).join('.');

export const issuesGrant = (statement) => /\bGRANT\b/i.test(String(statement));
export const issuesDynamicSql = (statement) => /\bIMMEDIATE\b/i.test(String(statement));

export const normalisedPath = (url) => {
  let p = String(url ?? '');
  for (let i = 0; i < 6; i++) {
    let n;
    try { n = new URL(p, WALK_HOST || 'http://walk.invalid').pathname; } catch { n = p; }
    try { n = decodeURIComponent(n); } catch {}
    n = n.replace(/\\/g, '/').replace(/\/{2,}/g, '/');
    if (n === p) break;
    p = n;
  }
  return p.toLowerCase();
};
const SQL_PATH = /\/sql\/statements/;
const PERMISSION_PATH = /\/unity-catalog\/(permissions|[^?]*grant)/;
const API_PATH = /\/api\//;
const refuse = (why) => { throw new Error(`walk refuses ${why}`); };
const refuseRequest = (url, method = 'GET', body = undefined) => {
  const p = normalisedPath(url), m = String(method || 'GET').toUpperCase();
  if (SQL_PATH.test(p)) refuse(`${p}: SQL goes through walkSqlExecutor`);
  if (PERMISSION_PATH.test(p) && m !== 'GET') refuse(`${m} ${p}: walks never change permissions`);
  if (API_PATH.test(p) && body != null && body !== '') {
    if (typeof body !== 'string') refuse(`a non-string body to ${p}`);
    if (issuesGrant(body)) refuse(`a GRANT body to ${p}`);
  }
};

const OWN_BODIES = new Map();
const own = (body, add) => { const n = (OWN_BODIES.get(body) || 0) + add; if (n > 0) OWN_BODIES.set(body, n); else OWN_BODIES.delete(body); };
const SCAN = new WeakMap();
const header = (head, name) => [...head.matchAll(new RegExp(`\\r\\n${name}:[ \\t]*([^\\r\\n]*)`, 'gi'))].map((m) => m[1].trim());
const takeBody = (s) => {
  if (!s.chunked) return s.buf.length >= s.length ? [s.buf.slice(0, s.length), s.buf.slice(s.length)] : null;
  let i = 0, out = '';
  for (;;) {
    const eol = s.buf.indexOf('\r\n', i);
    if (eol < 0) return null;
    const size = parseInt(s.buf.slice(i, eol).split(';')[0], 16);
    if (!Number.isFinite(size)) refuse('a malformed chunked body');
    if (size === 0) { const end = s.buf.indexOf('\r\n\r\n', eol - 2); return end < 0 ? null : [out, s.buf.slice(end + 4)]; }
    if (s.buf.length < eol + 2 + size + 2) return null;
    out += s.buf.slice(eol + 2, eol + 2 + size);
    i = eol + 2 + size + 2;
  }
};
const scanRequest = (s, chunk, encoding) => {
  if (s.raw) return;
  s.buf += typeof chunk === 'string' ? Buffer.from(chunk, encoding || 'utf8').toString('latin1') : Buffer.from(chunk.buffer ? new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength) : chunk).toString('latin1');
  for (;;) {
    if (!s.req) {
      s.buf = s.buf.replace(/^(\r\n)+/, '');
      if (s.buf.startsWith('PRI * HTTP/2')) refuse('raw HTTP/2 on a socket');
      const eol = s.buf.indexOf('\n');
      if (eol < 0) { if (s.buf.length > 16384) s.raw = !/^[A-Z]+ /.test(s.buf); return; }
      const line = s.buf.slice(0, eol).match(/^([A-Za-z]+)[ \t]+(\S+)[ \t]+HTTP\/\d/);
      if (!line) { if (s.seen) refuse('a malformed request on an HTTP socket'); s.raw = true; return; }
      const end = s.buf.indexOf('\r\n\r\n');
      if (end < 0) return;
      const head = s.buf.slice(0, end + 2), path = normalisedPath(line[2]), method = line[1].toUpperCase();
      s.buf = s.buf.slice(end + 4); s.seen = true;
      const lengths = header(head, 'content-length'), te = header(head, 'transfer-encoding').join(',').toLowerCase(), ce = header(head, 'content-encoding').join(',').toLowerCase();
      if (lengths.length > 1 || (lengths[0] && !/^\d+$/.test(lengths[0]))) refuse(`an ambiguous request body to ${path}`);
      if (PERMISSION_PATH.test(path) && method !== 'GET') refuse(`${method} ${path}: walks never change permissions`);
      if ((API_PATH.test(path) || SQL_PATH.test(path)) && ce && ce !== 'identity') refuse(`an encoded body to ${path}`);
      if (te && te !== 'chunked') refuse(`transfer-encoding ${te}`);
      s.req = { path, chunked: te === 'chunked' };
      s.length = Number(lengths[0] || 0); s.chunked = s.req.chunked;
    }
    const got = takeBody(s);
    if (!got) return;
    const [raw, rest] = got, body = Buffer.from(raw, 'latin1').toString('utf8'), { path } = s.req;
    if (SQL_PATH.test(path)) { if (!OWN_BODIES.has(body)) refuse(`${path}: SQL goes through walkSqlExecutor`); own(body, -1); }
    else if (API_PATH.test(path) && issuesGrant(body)) refuse(`a GRANT body to ${path}`);
    s.req = null; s.buf = rest;
  }
};

const bodyOf = (input, init) => (init && 'body' in init ? init.body : input instanceof Request ? input.body : undefined);
const guardedFetch = async (input, init = {}) => {
  const url = input instanceof Request ? input.url : input && typeof input === 'object' && 'url' in input ? input.url : input;
  refuseRequest(url, init?.method || input?.method || 'GET', bodyOf(input, init));
  return RAW_FETCH(input, init);
};
const urlOfArgs = (args) => {
  const [a, b] = args;
  const o = typeof a === 'object' && a && !(a instanceof URL) ? a : (typeof b === 'object' && b ? b : {});
  return { url: typeof a === 'string' || a instanceof URL ? new URL(o.path || '', String(a)).href : (o.path || '/'), method: o.method || 'GET' };
};

const PYTHON_PROGRAMS = new Set(['617ec0949fd4f0ea227ffdbb09c7914b6b28bf19b834c608e588b1d4709f4c48', 'ba5cda609e3ee0049254473fa381389d4dfba871ed19d32d6a324034a35d4c7d', '089dd3093b302466e38e4028ec19e36feb0a3ecd8111609053465345bc3e2233']);
const BROWSERS = new Set(['chrome', 'chromium', 'chromium-browser', 'chrome-headless-shell', 'headless_shell', 'ldd']);
const NODES = new Set([basename(process.execPath), 'node', 'nodejs', 'npm']);
const CHILD_ENV = `--import=${SELF}`;
const sha = (s) => createHash('sha256').update(String(s)).digest('hex');
const checkChild = (name, file, args, opts) => {
  if (name === 'exec' || name === 'execSync' || opts.shell) refuse(`a shell child process: ${String(file).slice(0, 80)}`);
  const b = basename(String(file));
  if (name === 'fork') { if (opts.execArgv && opts.execArgv.join(' ') !== process.execArgv.join(' ')) refuse('a forked node with its own flags'); return; }
  if (NODES.has(b)) { if (b !== 'npm' && String(args[0] ?? '').startsWith('-')) refuse(`node with flags: ${args.join(' ').slice(0, 80)}`); return; }
  if (/^python3?(\.\d+)?$/.test(b)) {
    const i = args.indexOf('-c');
    if (i < 0 || args.slice(0, i).some((f) => f !== '-I') || !PYTHON_PROGRAMS.has(sha(args[i + 1]))) refuse('a python program that is not a shipped walk helper');
    return;
  }
  if (!BROWSERS.has(b) || args.some((x) => /cmd-prefix|launcher|subprocess-path/i.test(String(x)))) refuse(`child process ${b}`);
};

const RAW_MODULES = /^(node:)?(http2|net|tls|dgram|worker_threads|cluster|inspector(\/promises)?|wasi|_http_\w+|_tls_\w+|_stream_wrap)$/;
const fromWalk = (parent) => !parent || (parent !== SELF && !/\/node_modules\//.test(parent));
const INSTALLED = Symbol.for('walkSql.guard');
if (!globalThis[INSTALLED]) {
  Object.defineProperty(globalThis, INSTALLED, { value: true });
  const http2 = process.getBuiltinModule('node:http2'), net = process.getBuiltinModule('node:net');
  const rawWriteGeneric = net.Socket.prototype._writeGeneric;
  net.Socket.prototype._writeGeneric = function (writev, data, encoding, cb) {
    if (this.connecting) return rawWriteGeneric.call(this, writev, data, encoding, cb);
    try {
      if (this.alpnProtocol === 'h2') refuse('a JavaScript write on an HTTP/2 socket');
      const s = SCAN.get(this) || { buf: '' }; SCAN.set(this, s);
      for (const d of writev ? data : [{ chunk: data, encoding }]) scanRequest(s, d.chunk, d.encoding);
    } catch (e) { this.destroy(e); return cb(e); }
    return rawWriteGeneric.call(this, writev, data, encoding, cb);
  };
  for (const mod of [http, https]) {
    for (const name of ['request', 'get']) {
      const raw = mod[name];
      mod[name] = (...args) => { const { url, method } = urlOfArgs(args); refuseRequest(url, name === 'get' ? 'GET' : method); return raw.apply(mod, args); };
    }
    if (mod.ClientRequest) mod.ClientRequest = new Proxy(mod.ClientRequest, { construct: (t, args, nt) => { const { url, method } = urlOfArgs(args); refuseRequest(url, method); return Reflect.construct(t, args, nt); } });
  }
  const rawConnect = http2.connect;
  http2.connect = (...args) => {
    const session = rawConnect.apply(http2, args), request = session.request.bind(session);
    session.request = (headers = {}, ...rest) => {
      const p = normalisedPath(headers[':path']), m = String(headers[':method'] || 'GET').toUpperCase();
      refuseRequest(p, m);
      if (API_PATH.test(p) && m !== 'GET') refuse(`${m} ${p} over HTTP/2`);
      return request(headers, ...rest);
    };
    return session;
  };
  for (const name of ['spawn', 'spawnSync', 'exec', 'execSync', 'execFile', 'execFileSync', 'fork']) {
    const raw = cp[name];
    cp[name] = (file, ...rest) => {
      const args = Array.isArray(rest[0]) ? rest.shift().map(String) : [];
      const opts = rest[0] && typeof rest[0] === 'object' ? rest.shift() : {};
      checkChild(name, file, args, opts);
      const env = { ...(opts.env || process.env), NODE_OPTIONS: CHILD_ENV };
      return raw.call(cp, file, args, { ...opts, env }, ...rest);
    };
  }
  registerHooks({ resolve: (specifier, context, next) => { if (RAW_MODULES.test(specifier) && fromWalk(context.parentURL)) refuse(`importing ${specifier}`); return next(specifier, context); } });
  const rawBuiltin = process.getBuiltinModule?.bind(process);
  if (rawBuiltin) process.getBuiltinModule = (id) => { if (RAW_MODULES.test(String(id))) refuse(`getBuiltinModule ${id}`); return rawBuiltin(id); };
  for (const name of ['binding', '_linkedBinding']) if (process[name]) process[name] = () => refuse(`process.${name}`);
  globalThis.fetch = guardedFetch;
  syncBuiltinESMExports();
}

export function walkSqlExecutor({ warehouse, host, token = process.env.WALK_TOKEN } = {}) {
  if (host != null && host !== '' && (() => { try { return new URL(host).origin !== WALK_HOST; } catch { return true; } })()) refuse(`host ${host}: walk SQL goes only to WALK_HOST`);
  const run = async (statement) => {
    if (!WALK_HOST) refuse('SQL without WALK_HOST');
    const body = JSON.stringify({ warehouse_id: warehouse, statement, wait_timeout: '50s' });
    own(body, 1);
    try {
      const r = await RAW_FETCH(`${WALK_HOST}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body });
      const j = await r.json().catch(() => ({}));
      return { state: j.status?.state || `http ${r.status}`, rows: j.result?.data_array || [], error: (j.status?.error?.message || j.message || '').slice(0, 300) };
    } finally { if (OWN_BODIES.has(body)) own(body, -1); }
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

const checkSnapshotGrant = (snapshot, exec, w, principal) => {
  if (!SNAPSHOTS.has(snapshot) || SNAPSHOTS.get(snapshot) !== exec?.sql) throw new Error('restoreGrants refuses a snapshot snapshotGrants did not take through this executor');
  if (w.principal !== principal) throw new Error(`restoreGrants refuses principal ${w.principal}`);
  if (!snapshot.some((s) => s.principal === w.principal && s.privilege === w.privilege && s.securable === w.securable)) throw new Error(`restoreGrants refuses ${w.privilege} on ${w.securable}: not in the snapshot`);
  if (!PRIVILEGE.test(w.privilege)) throw new Error(`restoreGrants refuses privilege ${w.privilege}`);
};

export async function restoreGrants(snapshot, wanted, { exec, principal, isOwned }) {
  for (const w of wanted) {
    checkSnapshotGrant(snapshot, exec, w, principal);
    if (!(await isOwned(w.securable))) throw new Error(`restoreGrants refuses ${w.securable}: the walk identity does not own it`);
  }
  const done = [];
  for (const w of wanted) {
    const [type, ...key] = w.securable.split(' ');
    const r = await RUNS.get(exec.sql)(`GRANT ${w.privilege} ON ${type} ${quoteKey(key.join(' '))} TO ${quote(w.principal)}`);
    done.push(`${r.state} ${w.privilege} ${w.securable}${r.error ? ' :: ' + r.error : ''}`);
  }
  return done;
}
