// REQ-1534: every walk that submits a build (POST /api/inspire/implement/submit) uninstalls what it built when it ends: normal end, a failed step, SIGTERM or SIGINT.
// One guard per walk. note() records a submitted (session, use case); runAll() runs the product's own uninstall path once per target and never deletes an App itself (D-C109-1).
// A second signal while the sweep runs joins the sweep; it never aborts it.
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

export function createGuard({ uninstall, log = console.log, exit = process.exit, proc = process } = {}) {
  const pending = new Map();
  let sweep = null;
  const keyOf = (t) => KEYS.map((k) => t[k] || '').join('|');
  const guard = {
    pending,
    // a submit that is itself an uninstall is not a build; a target with no session or use case cannot be uninstalled.
    noteRequest(url, postData) { const { target, uninstall: un } = targetOf(url, postData); if (!un) guard.note(target); },
    note(target) { if (target && target.session_id && target.use_case_id) pending.set(keyOf(target), target); },
    done(target) { pending.delete(keyOf(target)); },
    runAll() {
      if (!sweep) {
        sweep = (async () => {
          for (const [k, t] of [...pending]) {
            try { await uninstall(t); pending.delete(k); log(`  uninstalled ${t.session_id}/${t.use_case_id}`); } catch (e) { log(`  FAILED to uninstall ${t.session_id}/${t.use_case_id}: ${e && e.message}`); }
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
