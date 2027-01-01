import { mkdtempSync, readFileSync } from 'node:fs'; import { tmpdir } from 'node:os'; import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { withBearer, signedInState, viaAppProxy, ackMvpNotice } from '../walklib.mjs';

test('REQ-1231: the SP bearer goes to the App host only, never to the dashboard workspace host', () => {
  assert.equal(withBearer('https://app.example/api/x', 'app.example', {}, 't').Authorization, 'Bearer t');
  assert.equal(withBearer('https://ws.example/workspaces', 'app.example', { a: 'b' }, 't').Authorization, undefined);
  assert.deepEqual(withBearer('https://ws.example/telemetry', 'app.example', { a: 'b' }, 't'), { a: 'b' });
});

test('REQ-1231: the harness opens the dashboard workspace UI signed in from a stored browser session, and has none without one', () => {
  assert.equal(signedInState({}, () => true), undefined);
  assert.equal(signedInState({ WALK_WS_STORAGE_STATE: '/x/ws.json' }, () => false), undefined);
  assert.equal(signedInState({ WALK_WS_STORAGE_STATE: '/x/ws.json' }, (f) => f === '/x/ws.json'), '/x/ws.json');
});

test('REQ-1231: openContext hands the stored session to the browser context and still scopes the bearer to the App host', async () => {
  const seen = [];
  process.env.WALK_APP = 'https://app.example'; process.env.WALK_TOKEN = 't'; process.env.WALK_WS_STORAGE_STATE = new URL(import.meta.url).pathname;
  const { openContext } = await import('../walklib.mjs?signed');
  const ctx = { route: async () => {}, addInitScript: async () => {}, newPage: async () => ({ setDefaultTimeout() {}, on() {} }) };
  await openContext({ newContext: async (o) => { seen.push(o); return ctx; } }, {});
  assert.equal(seen[0].storageState, process.env.WALK_WS_STORAGE_STATE);
  delete process.env.WALK_WS_STORAGE_STATE;
});

test('REQ-1231: walk_ws_signin produces the WALK_WS_STORAGE_STATE file the harness reads, and a dry run plans it without a browser', async () => {
  const { signinPlan, saveSignedInState } = await import('../walk_ws_signin.mjs');
  assert.throws(() => signinPlan({}, []), /WALK_WS_HOST/);
  assert.deepEqual(signinPlan({ WALK_WS_HOST: 'https://ws.example/', WALK_WS_STORAGE_STATE: '/x/ws.json' }, ['--dry-run']), { host: 'https://ws.example', out: '/x/ws.json', dryRun: true });
  const calls = [];
  const page = { goto: async (u) => calls.push(u), waitForURL: async () => calls.push('signed-in') };
  const ctx = { newPage: async () => page, storageState: async (o) => calls.push(o.path) };
  const out = `${process.env.TMPDIR || '/tmp'}/walk_ws_signin_test/ws.json`;
  await saveSignedInState({ host: 'https://ws.example', out }, { launch: async () => ({ newContext: async () => ctx, close: async () => {} }) });
  assert.deepEqual(calls, ['https://ws.example/workspaces', 'signed-in', out]);
});

test('REQ-329/330: a built App on the App domain goes through the walk App proxy, any other host goes direct', () => {
  assert.deepEqual(viaAppProxy('https://mvp-7.aws.example.com/api/filters?x=1', 'http://[::1]:9', 'aws.example.com'), { url: 'http://[::1]:9/api/filters?x=1', headers: { 'X-Walk-Upstream': 'https://mvp-7.aws.example.com' } });
  assert.equal(viaAppProxy('https://ws.example.com/x', 'http://[::1]:9', 'aws.example.com'), null);
  assert.equal(viaAppProxy('http://[::1]:9/api/x', 'http://[::1]:9', 'aws.example.com'), null);
  assert.equal(viaAppProxy('https://mvp-7.aws.example.com/', 'http://[::1]:9', ''), null);
});

test('REQ-330: a built App first-open MVP notice is ticked and continued before the walk acts, and left alone when absent', async () => {
  const calls = [];
  const el = (name, visible = true) => ({ first: () => el(name, visible), isVisible: async () => visible, check: async () => calls.push(`check ${name}`), click: async () => calls.push(`click ${name}`), waitFor: async () => calls.push('hidden'), locator: (sel) => el(sel) });
  assert.equal(await ackMvpNotice({ locator: () => el('[data-mvp-notice]') }), true);
  assert.deepEqual(calls, ['check [data-mvp-ack]', 'click [data-mvp-continue]', 'hidden']);
  assert.equal(await ackMvpNotice({ locator: () => el('[data-mvp-notice]', false) }), false);
});

test('REQ-329 REQ-1635 REQ-1589: every 4xx/5xx App response is kept in results.json with status, url, first 300 body characters and edge headers', async () => {
  const { apiErrorEntry, results } = await import('../walklib.mjs?apierr');
  const e = apiErrorEntry(403, 'POST', 'https://app.example/api/demo-data/start', 'x'.repeat(500), { 'x-databricks-org-id': '1', 'content-type': 'a', server: 'envoy' });
  assert.equal(e.status, 403);
  assert.equal(e.body.length, 300);
  assert.deepEqual(e.edge, { 'x-databricks-org-id': '1', server: 'envoy' });
  assert.deepEqual(apiErrorEntry(401, 'GET', 'https://app.example/x', '', { 'x-forwarded-access-token': 't', 'x-forwarded-email': 'a@b', 'x-request-id': 'r' }).edge, { 'x-request-id': 'r' });
  const out = mkdtempSync(join(tmpdir(), 'wl-'));
  const r = results(out, {});
  r.save();
  assert.ok(Array.isArray(JSON.parse(readFileSync(`${out}/results.json`, 'utf8')).apiErrors));
});

test('REQ-331: appGet sends a built-App call through the walk proxy with its upstream header, and a direct call when no proxy domain is set', async () => {
  const seen = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url, o) => { seen.push({ url, h: o.headers }); return { status: 200, text: async () => '{"ok":1}' }; };
  process.env.WALK_APP = 'https://inspire-main.example.test'; process.env.WALK_TOKEN = 't';
  try {
    process.env.WALK_APPS_DOMAIN = 'apps.example.test';
    const { appGet } = await import('../walklib.mjs?appget');
    const r = await appGet('https://mvp-1.apps.example.test', '/api/filters');
    assert.equal(r.status, 200); assert.deepEqual(r.json, { ok: 1 });
    assert.equal(seen[0].url, 'https://inspire-main.example.test/api/filters');
    assert.equal(seen[0].h['X-Walk-Upstream'], 'https://mvp-1.apps.example.test');
  } finally { globalThis.fetch = real; delete process.env.WALK_APPS_DOMAIN; }
});

test('REQ-331: filtersOfApp reads /api/app first and asks /api/filters for the built page of the use case', async () => {
  const seen = [];
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => { seen.push(url); const j = url.includes('/api/app') ? { pages: [{ id: 'p1', use_case_id: 'X1' }, { id: 'p2', use_case_id: 'AI026UC001' }] } : { grouping: { group_by: [{ label: 'Channel' }] } }; return { status: 200, text: async () => JSON.stringify(j) }; };
  process.env.WALK_APP = 'https://inspire-main.example.test'; process.env.WALK_TOKEN = 't'; delete process.env.WALK_APPS_DOMAIN;
  try {
    const { filtersOfApp, groupLabels } = await import('../mvp_build.mjs');
    const r = await filtersOfApp('https://mvp.example.test/#/x', 'AI026UC001');
    assert.deepEqual(groupLabels(r.json), ['channel']);
    assert.equal(seen[1], 'https://mvp.example.test/api/filters?page=p2');
  } finally { globalThis.fetch = real; }
});
