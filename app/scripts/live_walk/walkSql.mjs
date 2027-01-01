import http from 'node:http';
import https from 'node:https';
import cp from 'node:child_process';
import { createHash } from 'node:crypto';
import { basename, dirname, join, sep } from 'node:path';
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { syncBuiltinESMExports, registerHooks } from 'node:module';

const { String, Number, parseInt, decodeURIComponent, URL, Error, Buffer, Object, JSON, Reflect, Request, Response, WeakMap, Map, Proxy, Symbol, Promise, Function, Array, RegExp, Set, TextDecoder, TextEncoder, Headers } = globalThis;
const uncurry = Function.prototype.bind.bind(Function.prototype.call);
const P = Object.freeze({
  wmHas: uncurry(WeakMap.prototype.has), wmGet: uncurry(WeakMap.prototype.get), wmSet: uncurry(WeakMap.prototype.set),
  mapHas: uncurry(Map.prototype.has), mapGet: uncurry(Map.prototype.get), mapSet: uncurry(Map.prototype.set), mapDelete: uncurry(Map.prototype.delete),
  push: uncurry(Array.prototype.push), join: uncurry(Array.prototype.join), split: uncurry(String.prototype.split), slice: uncurry(String.prototype.slice),
  reExec: uncurry(RegExp.prototype.exec), latin1: uncurry(Buffer.prototype.latin1Slice), utf8: uncurry(Buffer.prototype.utf8Slice), bufferFrom: Buffer.from,
  json: uncurry(Response.prototype.json), parse: JSON.parse, stringify: JSON.stringify, freeze: Object.freeze, defineProperty: Object.defineProperty, isFrozen: Object.isFrozen,
  construct: Reflect.construct, apply: Reflect.apply, create: Object.create, getPrototypeOf: Object.getPrototypeOf, ownKeys: Reflect.ownKeys,
  realpath: realpathSync.native, fileURLToPath, spawnSync: cp.spawnSync, execPath: process.execPath, env: { ...process.env },
});
const iterProto = (x) => P.getPrototypeOf(x);
for (const o of [String.prototype, RegExp.prototype, RegExp, Array.prototype, iterProto([][Symbol.iterator]()), iterProto(iterProto([][Symbol.iterator]())), iterProto(''[Symbol.iterator]()), iterProto(''.matchAll(/x/g)),
  WeakMap.prototype, Map.prototype, Set.prototype, Promise.prototype, Promise, JSON, Reflect, URL.prototype, URL, Request.prototype, Request, Response.prototype, Response, Headers.prototype,
  TextDecoder.prototype, TextEncoder.prototype]) P.freeze(o);

const SELF = import.meta.url;
const SELF_DIR = dirname(fileURLToPath(SELF));
const TRUSTED_ROOT = (() => { try { return P.realpath(join(SELF_DIR, 'node_modules')) + sep; } catch { return null; } })();
const RAW_FETCH = globalThis.fetch;
const RUNS = new WeakMap();
const SNAPSHOTS = new WeakMap();
const PRIVILEGE = /^[A-Z][A-Z_ ]*$/;
const WALK_HOST = (() => { try { return new URL(process.env.WALK_HOST).origin; } catch { return null; } })();
const quote = (name) => '`' + String(name).replace(/`/g, '``') + '`';
export const quoteKey = (key) => String(key).split('.').map(quote).join('.');
const SECURABLE = /^(CATALOG|SCHEMA|TABLE|VIEW|VOLUME|FUNCTION) ([A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+){0,2})$/;
export const quoteSecurable = (securable) => {
  const m = P.reExec(SECURABLE, String(securable));
  if (m === null) throw new Error(`walk refuses securable ${P.slice(String(securable), 0, 80)}: not one TYPE and name`);
  return `${m[1]} ${quoteKey(m[2])}`;
};
const PLAIN_KEY = /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*){0,2}$/;
const shownSecurable = (securable) => {
  const quoted = quoteSecurable(securable), m = P.reExec(SECURABLE, String(securable));
  return P.reExec(PLAIN_KEY, m[2]) === null ? quoted : `${m[1]} ${m[2]}`;
};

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
const own = (body, add) => { const n = (P.mapGet(OWN_BODIES, body) || 0) + add; if (n > 0) P.mapSet(OWN_BODIES, body, n); else P.mapDelete(OWN_BODIES, body); };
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
  s.buf += P.latin1(typeof chunk === 'string' ? P.bufferFrom(chunk, encoding || 'utf8') : P.bufferFrom(chunk.buffer ? new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength) : chunk));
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
    const raw = got[0], rest = got[1], body = P.utf8(P.bufferFrom(raw, 'latin1')), path = s.req.path;
    if (SQL_PATH.test(path)) { if (!P.mapHas(OWN_BODIES, body)) refuse(`${path}: SQL goes through walkSqlExecutor`); own(body, -1); }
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

const PYTHON_PROGRAMS = new Set(['8feba5957050489762c77a9d65a9d10e775f1880e321f82d351b32d77519c42c', '088e9e125f575692ec52b4d5f6c51aab60f321d09f8e1ab863e08aa3f8b3831a', 'ae93273b7cd885437966af81d4dc1bfde0939a67ccce0d5989c10bb59cc53eed', '617ec0949fd4f0ea227ffdbb09c7914b6b28bf19b834c608e588b1d4709f4c48', 'ba5cda609e3ee0049254473fa381389d4dfba871ed19d32d6a324034a35d4c7d', '089dd3093b302466e38e4028ec19e36feb0a3ecd8111609053465345bc3e2233', 'afee01e8c33f32de2679dd7db5268b036836f74222d4b3c371bd14077c38fc7b', 'f3e70e5f36779fd4b1a64d81387a4483d567fe7007fde4cdbe58aefef7689e1c']);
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
const trustedParent = (parent) => { try { return TRUSTED_ROOT !== null && P.slice(P.realpath(P.fileURLToPath(parent)), 0, TRUSTED_ROOT.length) === TRUSTED_ROOT; } catch { return false; } };
const fromWalk = (parent) => !parent || (parent !== SELF && !trustedParent(String(parent)));
const lock = (o, name, value) => P.defineProperty(o, name, { value, writable: false, configurable: false, enumerable: true });
const INSTALLED = Symbol.for('walkSql.guard');
if (!globalThis[INSTALLED]) {
  Object.defineProperty(globalThis, INSTALLED, { value: true });
  const http2 = process.getBuiltinModule('node:http2'), net = process.getBuiltinModule('node:net');
  const rawWriteGeneric = net.Socket.prototype._writeGeneric;
  net.Socket.prototype._writeGeneric = function (writev, data, encoding, cb) {
    if (this.connecting) return rawWriteGeneric.call(this, writev, data, encoding, cb);
    try {
      if (this.alpnProtocol === 'h2') refuse('a JavaScript write on an HTTP/2 socket');
      const s = P.wmGet(SCAN, this) || { buf: '' }; P.wmSet(SCAN, this, s);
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
  for (const name of ['binding', '_linkedBinding', 'execve', 'dlopen']) lock(process, name, () => refuse(`process.${name}`));
  if (rawBuiltin) lock(process, 'getBuiltinModule', process.getBuiltinModule);
  const wt = rawBuiltin('node:worker_threads');
  lock(wt, 'Worker', function Worker() { refuse('worker threads'); });
  lock(net.Socket.prototype, '_writeGeneric', net.Socket.prototype._writeGeneric);
  globalThis.fetch = guardedFetch;
  syncBuiltinESMExports();
}

export function walkSqlExecutor({ warehouse, host, token = process.env.WALK_TOKEN } = {}) {
  if (host != null && host !== '' && (() => { try { return new URL(host).origin !== WALK_HOST; } catch { return true; } })()) refuse(`host ${host}: walk SQL goes only to WALK_HOST`);
  const run = async (statement) => {
    if (!WALK_HOST) refuse('SQL without WALK_HOST');
    const body = P.stringify({ warehouse_id: warehouse, statement, wait_timeout: '50s' });
    own(body, 1);
    try {
      const r = await RAW_FETCH(`${WALK_HOST}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body });
      const j = await P.json(r).catch(() => ({}));
      return { state: j.status?.state || `http ${r.status}`, rows: j.result?.data_array || [], error: P.slice(String(j.status?.error?.message || j.message || ''), 0, 300) };
    } finally { if (P.mapHas(OWN_BODIES, body)) own(body, -1); }
  };
  const sql = async (statement) => {
    if (issuesGrant(statement)) throw new Error(`walk SQL refuses GRANT: ${P.slice(String(statement), 0, 60)}`);
    if (issuesDynamicSql(statement)) throw new Error(`walk SQL refuses EXECUTE IMMEDIATE: ${P.slice(String(statement), 0, 60)}`);
    return run(statement);
  };
  P.wmSet(RUNS, sql, P.freeze({ warehouse: String(warehouse), token: String(token) }));
  return P.freeze({ sql });
}

const GRANT_CHILD = `const q = (n) => '\`' + String(n).replace(/\`/g, '\`\`') + '\`';
const qk = (k) => String(k).split('.').map(q).join('.');
const sql = async (statement) => {
  const r = await fetch(A.host + '/api/2.0/sql/statements', { method: 'POST', headers: { Authorization: 'Bearer ' + A.token, 'Content-Type': 'application/json' }, body: JSON.stringify({ warehouse_id: A.warehouse, statement, wait_timeout: '50s' }) });
  const j = await r.json().catch(() => ({}));
  return { state: j.status?.state || 'http ' + r.status, rows: j.result?.data_array || [], error: String(j.status?.error?.message || j.message || '').slice(0, 300) };
};
const split = (securable) => { const [type, ...key] = securable.split(' '); return type + ' ' + qk(key.join(' ')); };
const out = { error: '', rows: [], done: [], skipped: [] };
try {
  if (A.op === 'show') {
    for (const s of A.securables) {
      const r = await sql('SHOW GRANTS ' + q(A.principal) + ' ON ' + s);
      if (r.state !== 'SUCCEEDED') throw new Error('SHOW GRANTS ' + s + ': ' + r.state + ' ' + r.error);
      for (const row of r.rows) out.rows.push([String(row[0]), String(row[1]), String(row[2]), String(row[3])]);
    }
  } else {
    const me = (await sql('SELECT current_user()')).rows[0]?.[0];
    const owned = [];
    for (const g of A.grants) {
      const r = await sql('DESCRIBE ' + split(g.securable).replace(' ', ' EXTENDED '));
      (me && r.rows.some((row) => /^owner$/i.test(row[0]) && row[1] === me) ? owned : out.skipped).push(g);
    }
    if (out.skipped.length && !A.skipUnowned) throw new Error('restoreGrants refuses ' + out.skipped[0].securable + ': the walk identity does not own it');
    for (const g of owned) {
      const r = await sql('GRANT ' + g.privilege + ' ON ' + split(g.securable) + ' TO ' + q(A.principal));
      out.done.push(r.state + ' ' + g.privilege + ' ' + g.securable + (r.error ? ' :: ' + r.error : ''));
    }
  }
} catch (e) { out.error = String(e?.message || e); }
process.stdout.write(JSON.stringify(out));
`;
const grantChannel = (exec, args) => {
  const cfg = P.wmGet(RUNS, exec);
  if (!cfg || !WALK_HOST) throw new Error('restoreGrants refuses a snapshot snapshotGrants did not take through this executor');
  const env = P.create(null);
  for (const k of P.ownKeys(P.env)) env[k] = P.env[k];
  env.NODE_OPTIONS = '';
  const opts = P.create(null);
  opts.input = `const A = ${P.stringify({ ...args, host: WALK_HOST, warehouse: cfg.warehouse, token: cfg.token })};\n${GRANT_CHILD}`;
  opts.env = env; opts.cwd = SELF_DIR; opts.maxBuffer = 64 * 1024 * 1024; opts.timeout = 600000; opts.windowsHide = true;
  const r = P.spawnSync(P.execPath, ['--input-type=module', '-'], opts);
  let out;
  try { out = P.parse(P.utf8(r.stdout)); } catch { throw new Error(`walk grant channel failed: ${P.slice(P.utf8(r.stderr || P.bufferFrom('')), 0, 300)}`); }
  if (out.error) throw new Error(out.error);
  return out;
};

export async function snapshotGrants(sql, principal, securables) {
  const who = String(principal), list = [];
  for (let i = 0; i < securables.length; i++) P.push(list, shownSecurable(securables[i]));
  const channel = P.wmHas(RUNS, sql);
  const rows = [];
  if (channel) { const got = grantChannel(sql, { op: 'show', principal: who, securables: list }).rows; for (let i = 0; i < got.length; i++) P.push(rows, got[i]); }
  else for (let i = 0; i < list.length; i++) {
    const r = await sql(`SHOW GRANTS ${quote(who)} ON ${list[i]}`);
    if (r.state !== 'SUCCEEDED') throw new Error(`SHOW GRANTS ${list[i]}: ${r.state} ${r.error}`);
    for (const row of r.rows) P.push(rows, row);
  }
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i], privilege = String(row[1]), securable = `${String(row[2])} ${String(row[3])}`;
    if (String(row[0]) !== who) continue;
    let seen = false;
    for (let j = 0; j < out.length; j++) if (out[j].privilege === privilege && out[j].securable === securable) seen = true;
    if (!seen) P.push(out, P.freeze({ principal: who, privilege, securable }));
  }
  P.freeze(out);
  if (channel) P.wmSet(SNAPSHOTS, out, sql);
  return out;
}

const checkSnapshotGrant = (snapshot, sqlFn, w, principal) => {
  if (!P.wmHas(SNAPSHOTS, snapshot) || P.wmGet(SNAPSHOTS, snapshot) !== sqlFn || !P.isFrozen(snapshot)) throw new Error('restoreGrants refuses a snapshot snapshotGrants did not take through this executor');
  if (w.principal !== principal) throw new Error(`restoreGrants refuses principal ${w.principal}`);
  let found = false;
  for (let i = 0; i < snapshot.length; i++) { const s = snapshot[i]; if (s.principal === w.principal && s.privilege === w.privilege && s.securable === w.securable) found = true; }
  if (!found) throw new Error(`restoreGrants refuses ${w.privilege} on ${w.securable}: not in the snapshot`);
  if (P.reExec(PRIVILEGE, w.privilege) === null) throw new Error(`restoreGrants refuses privilege ${w.privilege}`);
  quoteSecurable(w.securable);
};

export async function restoreGrants(snapshot, wanted, { exec, principal, isOwned, skipUnowned = false } = {}) {
  const who = String(principal), grants = [], sqlFn = exec?.sql;
  if (!P.wmHas(SNAPSHOTS, snapshot) || P.wmGet(SNAPSHOTS, snapshot) !== sqlFn) throw new Error('restoreGrants refuses a snapshot snapshotGrants did not take through this executor');
  for (let i = 0; i < wanted.length; i++) {
    const w = P.freeze({ principal: String(wanted[i].principal), privilege: String(wanted[i].privilege), securable: String(wanted[i].securable) });
    checkSnapshotGrant(snapshot, sqlFn, w, who);
    P.push(grants, w);
  }
  if (isOwned) for (let i = 0; i < grants.length; i++) if (!(await isOwned(grants[i].securable))) throw new Error(`restoreGrants refuses ${grants[i].securable}: the walk identity does not own it`);
  if (!grants.length) return [];
  const out = grantChannel(sqlFn, { op: 'restore', principal: who, grants, skipUnowned: skipUnowned === true });
  const done = [];
  for (let i = 0; i < out.done.length; i++) P.push(done, String(out.done[i]));
  for (let i = 0; i < out.skipped.length; i++) P.push(done, `skipped ${String(out.skipped[i].privilege)} ${String(out.skipped[i].securable)}: not owned`);
  return done;
}
