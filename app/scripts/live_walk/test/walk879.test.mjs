import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, judge, isRunGate } from '../walk879.mjs';
const ok = { status: 403, error: "You can't read 1 source table; ask the owner for SELECT: c.s.t" };
test('REQ-879: 403 with the owner wording passes', () => assert.deepEqual(judge(ok), []));
test('REQ-879: the 409 missing answer fails (nonexistent table is not this case)', () => assert.ok(judge({ status: 409, error: 'the preview cannot run because these source tables are missing or not readable' }).length >= 2));
test('REQ-879: 403 without the wording fails', () => assert.ok(judge({ status: 403, error: 'forbidden' }).length === 1));
test('REQ-879: no run with a use case fails', () => assert.ok(judge({ none: true }).length === 1));
test('REQ-879: the table is a required argument, not hard-coded', () => { assert.deepEqual(spec.needs, ['unreadable']); assert.ok(!/walk879_no_catalog/.test(String(spec.steps))); });
test('REQ-879: a session whose newest spec is still running is skipped, not judged as the table answer', () => {
  assert.ok(isRunGate(409, 'spec v1 is still filling; your edit applies after the current run'));
  assert.ok(!isRunGate(409, 'the build cannot read a source table: go/inspire needs read access'));
  assert.ok(!isRunGate(403, "You can't read 1 source table; ask the owner for SELECT: c.s.t"));
  assert.ok(judge({ none: true, gated: 3 }).length === 1, 'every session gated is still a FAIL, never a pass');
});
test('REQ-879: the App-side denial 409 stays a FAIL for this row (the assertion is unchanged)', () => {
  assert.ok(judge({ status: 409, error: 'the build cannot read a source table: go/inspire needs read access to this table' }).length >= 2);
});
test('REQ-879: page.evaluate gets ONE argument (Playwright rejects "Too many arguments")', async () => {
  let args = null;
  const page = { locator: () => ({ first: () => ({ waitFor: async () => {} }) }), evaluate: async (fn, ...rest) => { args = rest; if (rest.length > 1) throw new Error('Too many arguments'); return { status: 403, error: 'ask the owner for SELECT' }; } };
  await spec.steps(page, { unreadable: 'c.s.t' });
  assert.equal(args.length, 1);
  assert.equal(args[0].unreadable, 'c.s.t');
});
test('REQ-879: the result table name is unique per walk (a fixed name collides with an earlier use case result)', async () => {
  const stamps = [];
  const page = { locator: () => ({ first: () => ({ waitFor: async () => {} }) }), evaluate: async (fn, arg) => { stamps.push(arg.stamp); assert.ok(/walk879_\$\{stamp\}/.test(String(fn)) && !/walk879_out/.test(String(fn))); return { status: 403, error: 'ask the owner for SELECT' }; } };
  await spec.steps(page, { unreadable: 'c.s.t' }); await new Promise((r) => setTimeout(r, 5)); await spec.steps(page, { unreadable: 'c.s.t' });
  assert.ok(stamps[0] && stamps[1] && stamps[0] !== stamps[1]);
});
test('REQ-879: a 202 "starting" launch is followed to its settled 403 (the 202 itself is not the answer)', async () => {
  const calls = []; const real = globalThis.fetch;
  const json = (status, j) => ({ status, json: async () => j });
  globalThis.fetch = async (p, o) => {
    calls.push(`${o?.method || 'GET'} ${p}`);
    if (p === '/api/defaults') return json(200, { inspireDatabase: 'c.s', warehouseId: 'w' });
    if (p.startsWith('/api/inspire/sessions')) return json(200, [{ session_id: 1 }]);
    if (p.startsWith('/api/inspire/usecases')) return json(200, [{ id: 'U1', primary_table: 'a.b.c' }]);
    if (p === '/api/inspire/implement/submit') return json(202, { state: 'starting', launch_id: 'L1' });
    if (p === '/api/run/launch/L1') return calls.filter((x) => x.includes('launch/L1')).length < 3 ? json(202, { state: 'starting', launch_id: 'L1' }) : json(403, { error: "You can't read 1 source table; ask the owner for SELECT" });
    throw new Error(`unexpected ${p}`);
  };
  const page = { locator: () => ({ first: () => ({ waitFor: async () => {} }) }), evaluate: (fn, arg) => fn({ ...arg, followMs: 1 }) };
  try { await spec.steps(page, { unreadable: 'c.s.t' }); } finally { globalThis.fetch = real; }
  assert.equal(calls.filter((x) => x.includes('launch/L1')).length, 3);
  assert.deepEqual(await spec.expect(), []);
});
test('REQ-879: --route profile asks the person-identity route (POST /api/grouping/profile), never the App-identity submit', async () => {
  const calls = []; const real = globalThis.fetch;
  const json = (status, j) => ({ status, json: async () => j });
  globalThis.fetch = async (p, o) => {
    calls.push({ p, method: o?.method || 'GET', body: o?.body ? JSON.parse(o.body) : null });
    if (p === '/api/defaults') return json(200, { inspireDatabase: 'c.s', warehouseId: 'w' });
    if (p.startsWith('/api/inspire/sessions')) return json(200, [{ session_id: 1 }]);
    if (p.startsWith('/api/inspire/usecases')) return json(200, [{ id: 'U1', primary_table: 'a.b.c' }]);
    if (p === '/api/grouping/profile') return json(403, { error: "You can't read 1 source table; ask the owner for SELECT: c.s.t." });
    throw new Error(`unexpected ${p}`);
  };
  const page = { locator: () => ({ first: () => ({ waitFor: async () => {} }) }), evaluate: (fn, arg) => fn({ ...arg, followMs: 1 }) };
  try { await spec.steps(page, { unreadable: 'c.s.t', route: 'profile' }); } finally { globalThis.fetch = real; }
  assert.ok(!calls.some((c) => c.p === '/api/inspire/implement/submit'), 'the App-identity submit is never posted');
  const profile = calls.find((c) => c.p === '/api/grouping/profile');
  assert.equal(profile.method, 'POST');
  assert.equal(profile.body.table, 'c.s.t');
  assert.equal(profile.body.use_case_id, 'U1');
  assert.equal(profile.body.session_id, '1');
  assert.deepEqual(await spec.expect(), []);
});
import { applyExpected } from '../rowwalk.mjs';
test('REQ-879: the provoked 403 is not a bad response, any other 4xx/5xx or console error still is', () => {
  assert.deepEqual(spec.expectedBad, ['403 POST /api/grouping/profile']);
  const log = { badResponses: ['403 POST /api/grouping/profile'], consoleErrors: ['Failed to load resource: the server responded with a status of 403 ()'], pageErrors: [] };
  const r = applyExpected(log, spec.expectedBad);
  assert.deepEqual([r.badResponses, r.consoleErrors], [[], []]);
  const other = applyExpected({ ...log, badResponses: [...log.badResponses, '500 GET /api/x'], consoleErrors: [...log.consoleErrors, 'boom'] }, spec.expectedBad);
  assert.deepEqual([other.badResponses, other.consoleErrors], [['500 GET /api/x'], ['boom']]);
  assert.equal(applyExpected({ ...log, badResponses: [] }, spec.expectedBad).consoleErrors.length, 1, 'no declared response seen: nothing removed');
});
test('REQ-1534: an accepted submit (2xx) records the build assets it created in the walk ledger', async () => {
  const { mkdtempSync, readFileSync } = await import('node:fs'); const { tmpdir } = await import('node:os'); const { join } = await import('node:path');
  const ledger = join(mkdtempSync(join(tmpdir(), 'w879-')), 'l.txt'); process.env.WALK_ASSET_LEDGER = ledger;
  const page = { locator: () => ({ first: () => ({ waitFor: async () => {} }) }), evaluate: async () => ({ status: 200, error: '', created: { history: [{ dashboard_id: 'd9', job_id: 4 }] } }) };
  try { await spec.steps(page, { unreadable: 'c.s.t' }); } finally { delete process.env.WALK_ASSET_LEDGER; }
  assert.deepEqual(readFileSync(ledger, 'utf8').trim().split('\n').sort(), ['dashboard:d9', 'job:4']);
});
