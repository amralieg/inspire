import test from 'node:test'; import assert from 'node:assert/strict';
import { NEWWALK_ROWS, NEWWALK_FILES } from '../newwalkSpecs.mjs';
import { grantLogProblems, unreadableProblems, exportProblems } from '../walknw.mjs';

const mods = {};
for (const id of NEWWALK_ROWS) mods[id] = (await import('../' + NEWWALK_FILES[id])).spec;

test('NEWWALK: every row id has one walk spec with its own id, route, needs and expect', () => {
  assert.equal(new Set(NEWWALK_ROWS).size, 14);
  for (const id of NEWWALK_ROWS) { const s = mods[id]; assert.equal(s.id, id); assert.equal(typeof s.route({ session: 's' }), 'string'); assert.ok(Array.isArray(s.needs)); assert.equal(typeof s.expect, 'function'); assert.equal(typeof s.steps, 'function'); }
});
test('NEWWALK: with no facts every spec is FAIL, never a silent PASS', async () => {
  for (const id of NEWWALK_ROWS) assert.ok((await mods[id].expect(null, { catalogs: 'c', unreadable: 'c.s.t', expect: 'x.js' })).length > 0, id);
});

const logOk = "Inspire's App will get read access (USE CATALOG, SELECT) on: `cat1`, `cat2`\n  Catalog grants: 4 of 4 ran ✅\n";
test('REQ-0966: one grant line per catalog passes; missing catalog, partial grants, refusal fail', async () => {
  assert.deepEqual(grantLogProblems(logOk, ['cat1', 'cat2']), []);
  assert.ok(grantLogProblems(logOk, ['cat3']).length);
  assert.ok(grantLogProblems(logOk.replace('4 of 4', '3 of 4'), ['cat1']).length);
  assert.ok(grantLogProblems(logOk + 'Refused on 1 catalog, first reason: x', ['cat1']).length);
  assert.deepEqual(await mods['REQ-0966'].expect(null, { catalogs: 'cat1,cat2', facts: { log: logOk, run: { life_cycle_state: 'RUNNING' } } }), []);
  assert.ok((await mods['REQ-0966'].expect(null, { catalogs: 'cat1', facts: { log: logOk, run: { life_cycle_state: 'INTERNAL_ERROR' } } })).length);
});

const row = { listed: true, text: 'c.s.t No access Request Access', state: 'person', ticks: 0, ask: 1 };
test('unreadable rows (REQ-1121, 1164, 1284, 1392): good passes, each defect fails', async () => {
  assert.deepEqual(unreadableProblems(row, 't', { needAsk: true, needState: true }), []);
  for (const bad of [{ ...row, listed: false }, { ...row, text: 'Accessible' }, { ...row, ticks: 1 }, { ...row, ask: 0 }, { ...row, state: '' }]) assert.ok(unreadableProblems(bad, 't', { needAsk: true, needState: true }).length);
  assert.deepEqual(await mods['REQ-1121'].expect(null, { unreadable: 't', facts: row }), []);
  assert.ok((await mods['REQ-1164'].expect(null, { unreadable: 't', facts: { ...row, state: 'x' } })).length);
  assert.deepEqual(await mods['REQ-1284'].expect(null, { unreadable: 't', facts: { ...row, ask: 0 } }), []);
  const f = { ok: [{ t: 'a', listed: true, ticks: 1, text: 'a Accessible' }], bad: [{ t: 'b', f: row }], assets: ['index-ab.js'] };
  assert.deepEqual(await mods['REQ-1392'].expect(null, { expect: 'index-ab.js', facts: f }), []);
  assert.ok((await mods['REQ-1392'].expect(null, { expect: 'index-zz.js', facts: f })).length);
});

test('REQ-1129: check 200 and launch pass; a 403 check or no launch fails', async () => {
  const c = (path, status, method = 'POST') => ({ path, status, method });
  assert.deepEqual(await mods['REQ-1129'].expect(null, { facts: { calls: [c('/api/run/check', 200), c('/api/run', 202)] } }), []);
  assert.ok((await mods['REQ-1129'].expect(null, { facts: { calls: [c('/api/run/check', 403)] } })).length >= 2);
});
test('REQ-1383 / 1218: 200 with content passes; 502 or empty fails', async () => {
  const ok = { calls: [{ status: 200 }], text: 'Domains: Sales, Operations, Finance and many more tables placed' };
  assert.deepEqual(await mods['REQ-1383'].expect(null, { facts: ok }), []);
  assert.ok((await mods['REQ-1383'].expect(null, { facts: { ...ok, calls: [{ status: 502 }] } })).length);
  assert.deepEqual(await mods['REQ-1218'].expect(null, { facts: { calls: [{ status: 200 }], totals: ['$1.2M'], n: 1 } }), []);
  assert.ok((await mods['REQ-1218'].expect(null, { facts: { calls: [{ status: 403 }], totals: [], n: 0 } })).length);
});
test('REQ-1117 / 1279 / 1333 / 1286 / 1374 / 118: good passes, planted defect fails', async () => {
  const seen = { pages: ['a'], permission: 0, verdict: [], text: '' };
  assert.deepEqual(await mods['REQ-1117'].expect(null, { facts: seen }), []);
  assert.ok((await mods['REQ-1117'].expect(null, { facts: { ...seen, permission: 1 } })).length);
  assert.deepEqual(await mods['REQ-1279'].expect(null, { facts: { lake: [{ status: 200 }], seen, stmts: [] } }), []);
  assert.ok((await mods['REQ-1279'].expect(null, { facts: { lake: [{ status: 403, method: 'GET', path: '/l' }], seen, stmts: [] } })).length);
  assert.deepEqual(await mods['REQ-1333'].expect(null, { facts: { dialog: 'Permission Required GRANT BROWSE ON CATALOG c', copy: 1, body: 'x' } }), []);
  assert.ok((await mods['REQ-1333'].expect(null, { facts: { dialog: 'Permission Required', copy: 1, body: '{"error_code"' } })).length >= 2);
  assert.deepEqual(await mods['REQ-1286'].expect(null, { facts: { texts: ['Calculate value', 'Kinds'] } }), []);
  assert.ok((await mods['REQ-1286'].expect(null, { facts: { texts: ['x', 'Pick By group'] } })).length);
  assert.deepEqual(exportProblems([{ status: 200 }], [{ name: 'a', bytes: 5 }]), []);
  assert.ok(exportProblems([{ status: 404, path: '/x' }], [{ name: 'a', bytes: 0 }]).length >= 2);
  assert.deepEqual(await mods['REQ-118'].expect(null, { facts: { pages: 3, body: 'ok', appLink: 1, alerts: 0 } }), []);
  assert.ok((await mods['REQ-118'].expect(null, { facts: { pages: 3, body: 'Readiness failed', appLink: 0, alerts: 0 } })).length >= 2);
});
