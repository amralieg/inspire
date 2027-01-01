// REQ-620 (walk620j): docs/save writes with the App's own token, and the product needs the App to hold CAN MANAGE on the run's
// business folder (the output write check). A fresh scratch App walking an older run's folder held only CAN EDIT, so every save
// was refused ("does not have Manage permissions"). The walk fixture now gives the App CAN MANAGE first, and stops red if it cannot.
import test from 'node:test'; import assert from 'node:assert/strict';
import { ownRunFolder, grantAppFolder, DOCS_BUTTON, OVERALL_NAMES, DOCS_WAIT_MS } from '../fixture.mjs';
import { readFileSync } from 'node:fs';

const SP = '00000000-0000-4000-8000-000000000001';
function fakeWorkspace(levels, { patchStatus = 200 } = {}) {
  const calls = [];
  const acl = () => ({ access_control_list: Object.entries(levels).map(([name, level]) => ({ service_principal_name: name, all_permissions: [{ permission_level: level }] })) });
  const fetchImpl = async (url, opts = {}) => {
    const path = new URL(url).pathname; const method = opts.method || 'GET';
    calls.push(`${method} ${path}`);
    const reply = (status, body) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body) });
    if (path === '/api/2.0/workspace/get-status') return reply(200, { object_type: 'DIRECTORY', object_id: 42 });
    if (path === '/api/2.0/permissions/directories/42' && method === 'GET') return reply(200, acl());
    if (path === '/api/2.0/permissions/directories/42' && method === 'PATCH') {
      if (patchStatus >= 300) return reply(patchStatus, { message: 'refused' });
      for (const a of JSON.parse(opts.body).access_control_list) levels[a.service_principal_name] = a.permission_level;
      return reply(200, acl());
    }
    return reply(404, { message: 'no route' });
  };
  return { calls, fetchImpl, levels };
}
const call = (ws) => grantAppFolder({ host: 'https://ws.example', token: 't', appSp: SP, folder: '/Workspace/Users/x/out', fetchImpl: ws.fetchImpl });

test('an App with only CAN EDIT on the folder is given CAN MANAGE', async () => {
  const ws = fakeWorkspace({ [SP]: 'CAN_EDIT' });
  const r = await call(ws);
  assert.equal(ws.levels[SP], 'CAN_MANAGE');
  assert.ok(ws.calls.includes('PATCH /api/2.0/permissions/directories/42'));
  assert.equal(r.granted, true);
});

test('an App that already holds CAN MANAGE is left alone', async () => {
  const ws = fakeWorkspace({ [SP]: 'CAN_MANAGE' });
  const r = await call(ws);
  assert.equal(r.granted, false);
  assert.ok(!ws.calls.some((c) => c.startsWith('PATCH')));
});

test('a refused grant stops the walk with the workspace answer', async () => {
  const ws = fakeWorkspace({ [SP]: 'CAN_EDIT' }, { patchStatus: 403 });
  await assert.rejects(call(ws), /CAN MANAGE.*HTTP 403.*refused/);
});

test('walk620 finds the docs button on a run that already has documents (REQ-620 walk620k, REQ-562 label)', () => {
  assert.ok(DOCS_BUTTON.test('Strategy Docs for 20'));
  assert.ok(DOCS_BUTTON.test('Update Strategy Docs for 20'));
  assert.ok(!DOCS_BUTTON.test('Calculate value for 20'));
  const src = readFileSync(new URL('../walk620.mjs', import.meta.url), 'utf8');
  assert.match(src, /name: DOCS_BUTTON/);
  assert.doesNotMatch(src, /\/\^Strategy Docs for/);
});

test('walk620 matches the saved file names the App really makes and waits long enough for 61 files (REQ-620 walk620l)', () => {
  const made = ['Live_walk_deck_20_selected.pptx', 'Live_walk_catalog_20_selected.pdf', 'Live_walk_use_cases_20_selected.xlsx'];
  for (const re of OVERALL_NAMES) assert.ok(made.some((n) => re.test(n)), String(re));
  assert.ok(DOCS_WAIT_MS >= 900000);
  const src = readFileSync(new URL('../walk620.mjs', import.meta.url), 'utf8');
  assert.match(src, /OVERALL_NAMES/);
  assert.doesNotMatch(src, /deck\\\.pptx\$/);
});

test('must fail before the fix: the lifecycle walk makes its own run folder under the walk SP home and gives the App CAN MANAGE on it', async () => {
  const levels = {}; const calls = [];
  const reply = (status, body) => ({ ok: status < 300, status, text: async () => JSON.stringify(body) });
  const fetchImpl = async (url, opts = {}) => {
    const path = new URL(url).pathname; const method = opts.method || 'GET'; calls.push(`${method} ${path}`);
    if (path === '/api/2.0/preview/scim/v2/Me') return reply(200, { userName: 'walk-sp-id' });
    if (path === '/api/2.0/workspace/mkdirs') return reply(200, {});
    if (path === '/api/2.0/workspace/get-status') return reply(200, { object_id: 7 });
    if (path === '/api/2.0/permissions/directories/7' && method === 'PATCH') { for (const a of JSON.parse(opts.body).access_control_list) levels[a.service_principal_name] = a.permission_level; }
    return reply(200, { access_control_list: Object.entries(levels).map(([n, l]) => ({ service_principal_name: n, all_permissions: [{ permission_level: l }] })) });
  };
  const folder = await ownRunFolder({ host: 'https://ws.example', token: 't', appSp: SP, stamp: 'abc', fetchImpl });
  assert.equal(folder, '/Workspace/Users/walk-sp-id/c98_lifecycle_abc');
  assert.equal(levels[SP], 'CAN_MANAGE');
  assert.ok(calls.includes('POST /api/2.0/workspace/mkdirs'));
  await assert.rejects(ownRunFolder({ host: 'https://ws.example', token: 't', appSp: SP, stamp: 'x', fetchImpl: async () => reply(403, { message: 'no' }) }), /could not make its own run folder.*403/);
});
test('lifecycle.mjs asks the walk SP own folder for discovery output (no default output folder)', () => {
  const src = readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8');
  assert.match(src, /ownRunFolder\(/);
  assert.doesNotMatch(src, /out: a\.out/);
});
test('REQ-1637: a folder under --out-base is made without any permission call (the App folder already gives users CAN MANAGE)', async () => {
  const calls = [];
  const reply = (status, body) => ({ ok: status < 300, status, text: async () => JSON.stringify(body) });
  const fetchImpl = async (url, opts = {}) => { calls.push(`${opts.method || 'GET'} ${new URL(url).pathname}`); return reply(200, {}); };
  const folder = await ownRunFolder({ host: 'https://ws.example', token: 't', appSp: SP, stamp: 'abc', base: '/Workspace/Shared/inspire-ai/apps/app1', fetchImpl });
  assert.equal(folder, '/Workspace/Shared/inspire-ai/apps/app1/c98_lifecycle_abc');
  assert.deepEqual(calls, ['POST /api/2.0/workspace/mkdirs']);
});
test('REQ-1637: lifecycle.mjs passes --out-base to ownRunFolder', () => {
  assert.match(readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8'), /base: a\['out-base'\]/);
});
test('REQ-1637: fixtureTables creates both source tables as the walk identity and names them, and stops red on a refusal', async () => {
  const { fixtureTables } = await import('../fixture.mjs');
  const sent = [];
  const ok = async (url, opts) => { sent.push(JSON.parse(opts.body).statement); return { ok: true, status: 200, text: async () => JSON.stringify({ status: { state: 'SUCCEEDED' } }) }; };
  assert.deepEqual(await fixtureTables({ host: 'https://ws.example', token: 't', schema: 'c.s', warehouse: 'w', fetchImpl: ok }), ['c.s.orders', 'c.s.order_items']);
  assert.equal(sent.length, 2); assert.match(sent[0], /^CREATE OR REPLACE TABLE c\.s\.orders /);
  await assert.rejects(fixtureTables({ host: 'https://ws.example', token: 't', schema: 'c.s', warehouse: 'w', fetchImpl: async () => ({ ok: false, status: 403, text: async () => JSON.stringify({ message: 'no' }) }) }), /could not make its source tables.*403/);
});
test('REQ-1637: lifecycle.mjs makes its own source tables when --fixture-catalog is given without --tables', () => {
  assert.match(readFileSync(new URL('../lifecycle.mjs', import.meta.url), 'utf8'), /fixtureTables\(/);
});
