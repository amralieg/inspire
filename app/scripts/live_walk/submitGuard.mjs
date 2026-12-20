// REQ-1534: every walk that submits a build (POST /api/inspire/implement/submit) uninstalls what it built when it ends: normal end, a failed step, SIGTERM or SIGINT.
// One guard per walk. note() records a submitted (session, use case); runAll() runs the product's own uninstall path once per target and never deletes an App itself (D-C109-1).
// A second signal while the sweep runs joins the sweep; it never aborts it.
// A submit is recorded only after its answer is 2xx: a refused submit (403 on another run's session, 409 while a build runs) built nothing of this walk's, so it is never uninstalled.
// An uninstall that fails is appended to a per-user leak ledger (retry: node submitGuard.mjs --retry) and turns the walk's exit code non-zero.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync, existsSync, openSync, closeSync, unlinkSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { UNINSTALL_PATH } from './walk1469States.mjs';

export const SUBMIT_RE = /\/api\/inspire\/implement\/submit/;
const KEYS = ['session_id', 'inspire_database', 'warehouse_id', 'use_case_id'];

// target of one submit request: the query string and the JSON body both carry session_id, use_case_id, inspire_database, warehouse_id.
export function targetOf(url, postData) {
  let body = {}; try { body = JSON.parse(postData || '{}') || {}; } catch { /* not json */ }
  const q = (() => { try { return new URL(url, 'http://x').searchParams; } catch { return new URLSearchParams(); } })();
  const pick = (k) => q.get(k) || body[k] || (body.spec && body.spec[k]) || '';
  const t = Object.fromEntries(KEYS.map((k) => [k, String(pick(k) || '')]));
  if (!t.use_case_id && body.spec) t.use_case_id = String(body.spec.use_case_id || '');
  return { target: t, uninstall: Boolean(body.spec && body.spec.uninstall) };
}

export function leakLedger(env = process.env) {
  if (env.WALK_LEAK_LEDGER) return env.WALK_LEAK_LEDGER;
  const d = join(tmpdir(), `run_assets_${process.getuid ? process.getuid() : 0}`);
  mkdirSync(d, { recursive: true });
  return join(d, 'walk_uninstalls.jsonl');
}

// REQ-1534: the ledger also holds handoffs ({kind:'handoff'}): a WAITING walk's still-building version, which only a --read-only follow-up of the same target may uninstall.
// Rows with no kind are leaks. Every read-modify-write holds an exclusive lock file beside the ledger (the same idea as owned_cleanup._locked), stale after 30 s.
const rowsOf = (ledger) => (existsSync(ledger) ? readFileSync(ledger, 'utf8').split('\n').filter(Boolean) : []);
const sleepSync = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
export function locked(ledger, fn) {
  const lock = ledger + '.lock'; const t0 = Date.now();
  for (;;) {
    try { closeSync(openSync(lock, 'wx')); break; } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      try { if (Date.now() - statSync(lock).mtimeMs > 30000) unlinkSync(lock); } catch { /* released meanwhile */ }
      if (Date.now() - t0 > 40000) throw new Error(`ledger lock ${lock} not released`);
      sleepSync(25);
    }
  }
  try { return fn(); } finally { try { unlinkSync(lock); } catch { /* already gone */ } }
}
const isHandoff = (line) => { try { return JSON.parse(line).kind === 'handoff'; } catch { return false; } };
const sameTarget = (line, t) => { try { const r = JSON.parse(line); return r.kind === 'handoff' && KEYS.every((k) => (r[k] || '') === (t[k] || '')); } catch { return false; } };
export const recordHandoff = (ledger, t) => locked(ledger, () => { if (!rowsOf(ledger).some((l) => sameTarget(l, t))) appendFileSync(ledger, JSON.stringify({ ...t, kind: 'handoff' }) + '\n'); });
export const hasHandoff = (ledger, t) => locked(ledger, () => rowsOf(ledger).some((l) => sameTarget(l, t)));
export const removeHandoff = (ledger, t) => locked(ledger, () => writeFileSync(ledger, rowsOf(ledger).filter((l) => !sameTarget(l, t)).map((l) => l + '\n').join('')));

export function createGuard({ uninstall, log = console.log, exit = process.exit, proc = process, ledger = leakLedger() } = {}) {
  const pending = new Map();
  const recorded = new Set();
  let leaked = 0;
  let sweep = null;
  const keyOf = (t) => KEYS.map((k) => t[k] || '').join('|');
  const guard = {
    pending,
    // a submit that is itself an uninstall is not a build; a target with no session or use case cannot be uninstalled.
    noteRequest(url, postData) { const { target, uninstall: un } = targetOf(url, postData); if (!un) guard.note(target); },
    // resp is the submit's own answer ({ ok } from fetch, or a Playwright response with ok()): only a 2xx means this walk built the version.
    noteAnswer(target, resp) { const ok = resp && (typeof resp.ok === 'function' ? resp.ok() : resp.ok); if (ok) guard.note(target); },
    // a browser walk: record a submit from the page only once its response is 2xx.
    watchPage(page) {
      page.on('response', (resp) => { const r = resp.request(); if (r.method() === 'POST' && SUBMIT_RE.test(r.url()) && resp.ok()) guard.noteRequest(r.url(), r.postData() || ''); });
      return page;
    },
    get leaked() { return leaked; },
    // the walk's own exit code, made non-zero when an uninstall failed.
    exitCode(code) { return leaked && !code ? 1 : code; },
    note(target) { if (target && target.session_id && target.use_case_id) pending.set(keyOf(target), target); },
    done(target) { pending.delete(keyOf(target)); },
    // a WAITING walk leaves its build for the --read-only follow-up, on record in the ledger (survives a crash of either walk).
    handoff(target) { guard.done(target); recordHandoff(ledger, target); },
    // a --read-only walk may uninstall only a target a WAITING walk handed off.
    owns(target) { return hasHandoff(ledger, target); },
    release(target) { removeHandoff(ledger, target); },
    runAll() {
      if (!sweep) {
        sweep = (async () => {
          for (const [k, t] of [...pending]) {
            try { await uninstall(t); pending.delete(k); log(`  uninstalled ${t.session_id}/${t.use_case_id}`); } catch (e) {
              if (recorded.has(k)) continue;  // a second sweep (a signal after the walk's own) logs and records a target once
              recorded.add(k); leaked += 1;
              log(`  FAILED to uninstall ${t.session_id}/${t.use_case_id}: ${e && e.message}; kept in ${ledger} (retry: node submitGuard.mjs --retry)`);
              try { locked(ledger, () => appendFileSync(ledger, JSON.stringify(t) + '\n')); } catch (w) { log(`  could not write ${ledger}: ${w && w.message}`); }
            }
          }
        })().finally(() => { sweep = null; });
      }
      return sweep;
    },
    install() {
      const onSig = (sig) => { log(`signal ${sig}: uninstalling what this walk built`); guard.runAll().then(() => exit(128 + (sig === 'SIGINT' ? 2 : 15))); };
      proc.on('SIGTERM', () => onSig('SIGTERM')); proc.on('SIGINT', () => onSig('SIGINT'));
      return guard;
    },
  };
  return guard;
}

// runs fn; whatever ends it (return, throw), the guard uninstalls what was submitted, then the original result or error continues.
export async function guarded(guard, fn) {
  try { return await fn(); } finally { await guard.runAll(); }
}

// the App's own uninstall route, called as the walk (fetch with the walk token); a refusal throws so the sweep logs it.
export function appUninstaller(api) {
  return async (t) => {
    const qs = new URLSearchParams(Object.entries(t).filter(([, v]) => v)).toString();
    const r = await api('POST', `${UNINSTALL_PATH}?${qs}`, {});
    if (!r.ok) throw new Error(`uninstall ${r.status} ${String(r.text || '').slice(0, 200)}`);
  };
}

// node submitGuard.mjs --retry [ledger]: uninstalls every target a walk failed to uninstall (WALK_APP and WALK_TOKEN or WALK_TOKEN_FILE set); keeps the ones that fail again.
export async function retryLedger(ledger, uninstall, log = console.log) {
  if (!existsSync(ledger)) return [];
  const failed = []; const cleared = [];
  for (const line of locked(ledger, () => rowsOf(ledger))) {
    if (isHandoff(line)) continue;  // a handoff is a build still running: never a leak
    const t = JSON.parse(line);
    try { await uninstall(t); cleared.push(line); log(`  uninstalled ${t.session_id}/${t.use_case_id}`); } catch (e) { failed.push(line); log(`  FAILED again ${t.session_id}/${t.use_case_id}: ${e && e.message}`); }
  }
  // rows added or released while the retry ran stay: only the lines this retry uninstalled are dropped
  locked(ledger, () => writeFileSync(ledger, rowsOf(ledger).filter((l) => !cleared.includes(l)).map((l) => l + '\n').join('')));
  return failed;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href && process.argv[2] === '--retry') {
  const { currentToken } = await import('./walkToken.mjs');
  const app = (process.env.WALK_APP || '').replace(/\/$/, '');
  const api = async (method, path, body) => { const r = await fetch(app + path, { method, headers: { Authorization: `Bearer ${currentToken()}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }); return { ok: r.ok, status: r.status, text: (await r.text()).slice(0, 300) }; };
  const left = await retryLedger(process.argv[3] || leakLedger(), appUninstaller(api));
  process.exit(left.length ? 1 : 0);
}
