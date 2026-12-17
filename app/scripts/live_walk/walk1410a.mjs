// REQ-1410: with __inspire_session absent, run-figures and value/answers answer 200 (a missing table is no scope), and the pages that call them open without an error.
// Usage: --tables c.s.t1,c.s.t2 (REQ-1410 session start): press Start through the wizard first (journey.mjs --phase start, no second wizard here); the start call must be 2xx (never 403), so the backend created __inspire_session on first use; then read run-figures and value/answers for the session that start created (the walk person is its launcher, so 200; a fixed id such as 1 has no row once the table exists and is refused 403 by design, C98-VALUE-403). Without --tables: --session <id> (default 1) is read as is.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
import * as lib from './walklib.mjs';

async function read(page, path) {
  const d = await (await page.context().request.get(`${lib.APP}/api/defaults`)).json().catch(() => ({}));
  const db = d.inspire_database || d.inspireDatabase || d.database || '';
  const wh = d.warehouse_id || d.warehouseId || '';
  const q = new URLSearchParams({ inspire_database: db, warehouse_id: wh, session_id: SESSION }).toString();
  const r = await page.context().request.get(`${lib.APP}${path}?${q}`);
  return { status: r.status(), body: (await r.text()).slice(0, 200), db, wh };
}
let SESSION = '1';
// The start of a session is one journey.mjs run for this viewport (journey writes results.json with meta.startCalls and meta.session); its own rows already fail on any console error or 4xx/5xx.
export function startSession(a, width, run = spawnSync) {
  const vp = width >= 1440 ? 'desktop' : 'laptop';
  const out = `${a.out}/start_${vp}`;
  const r = run(process.execPath, [new URL('./journey.mjs', import.meta.url).pathname, '--phase', 'start', '--tables', String(a.tables), '--vp', vp, '--out', out, '--business', 'REQ-1410 walk'], { encoding: 'utf8', timeout: 1500000 });
  try {
    const j = JSON.parse(readFileSync(`${out}/results.json`, 'utf8'));
    const bad = (j.rows || []).filter((x) => x.rag === 'FAIL' || x.rag === 'BLOCKED').map((x) => `${x.id}:${x.error || x.cause}`);
    return { calls: (j.meta || {}).startCalls || [], launched: !!(j.meta || {}).launched, session: (j.meta || {}).session, error: bad.length ? bad.join('; ').slice(0, 300) : '' };
  } catch (e) { return { calls: [], launched: false, error: `journey gave no results (rc=${r.status}): ${String(e.message).slice(0, 120)}` }; }
}
// The session to read: the one this walk's own start created; a start that gave no id is a failed row, never a fallback to a fixed id.
export function sessionToRead(start, fallback) { return start ? String((start.session ?? '') || '') : String(fallback || '1'); }
export const spec = {
  id: 'REQ-1410', title: 'run-figures and value/answers answer 200 when __inspire_session is absent', needs: [],
  route: (a) => { SESSION = String(a.session || '1'); return a.tables ? '/#/start' : `/#/review/${SESSION}`; },
  async steps(page, a) {
    if (a.tables) { spec.start = startSession(a, page.viewportSize().width); SESSION = sessionToRead(spec.start); if (!SESSION) return; await page.goto(`${lib.APP}/#/review/${SESSION}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); }
    if (!SESSION) return;
    for (const p of ['/api/inspire/run-figures', '/api/inspire/value/answers']) {
      const r = await read(page, p);
      console.log(`API ${p} session=${SESSION} status=${r.status} haveDb=${!!r.db} haveWh=${!!r.wh} body=${r.body.replace(/\s+/g, ' ').slice(0, 120)}`);
      (spec.api ||= {})[p] = r;
    }
    await lib.settle(page, 4000);
  },
  async expect(page) {
    const c = checks();
    if (spec.start) { const s = spec.start; c.ok(!s.error, `session start: ${s.error}`); c.ok(s.calls.length > 0, 'session start: no POST /api/run seen'); c.ok(s.calls.every((x) => /^POST \/api\/run 2\d\d$/.test(x)), `session start: ${s.calls.join(', ')}, expected 2xx`); c.ok(s.launched, 'session start: the wizard never reached the Monitor'); c.ok(!!s.session, 'session start: journey gave no session id to read'); spec.start = null; }
    for (const [p, r] of Object.entries(spec.api || {})) {
      c.ok(r.db && r.wh, `${p}: defaults gave no inspire_database or warehouse_id`);
      c.ok(r.status === 200, `${p}: HTTP ${r.status}, expected 200 (${r.body})`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
