import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'nw7f-'));
const file = (n, t) => { const p = join(dir, n); writeFileSync(p, t); return p; };
const HIST = join(dir, 'hist.json'); const LISTING = join(dir, 'listing.txt'); const APPLOG = join(dir, 'app.log');
for (const f of [HIST, LISTING, APPLOG]) writeFileSync(f, '');
process.env.WALK_APP = 'https://app.test'; process.env.WALK_TOKEN = 'tok-a'; delete process.env.WALK_TOKEN_FILE;
process.argv.push('--session', 's1', '--uc', 'u1', '--out', dir, '--tables', 'cust.sales.orders,cust.sales.items', '--mvp-app', 'https://mvp.test/',
  '--work-listing', LISTING, '--assets-cache', '/cache', '--sql-history', HIST, '--inspire-db', 'main.inspire', '--policied', 'cust.sales.orders', '--unreadable', 'cust.sales.payroll',
  '--deployer-catalog', 'vault', '--token-b', 'tok-b', '--token-c', 'tok-c', '--app-log', APPLOG);
const APP = 'https://app.test';
const { STEPS } = await import('../nw7Steps.mjs');
const run = (req, page) => STEPS.find((s) => s.req === req).fn({ page, vp: 'desktop' });

function stub(cfg = {}) {
  const handlers = []; const urls = [];
  const emit = (list) => { for (const r of list || []) for (const h of handlers) h({ url: () => r.url, status: () => r.status ?? 200, request: () => ({ method: () => r.method || 'GET', postDataJSON: () => r.req }), text: async () => r.body ?? '' }); };
  const loc = (key) => {
    const c = cfg.loc?.[key] || {}; const o = {
      count: async () => (typeof c.count === 'function' ? c.count() : c.count ?? 0), first: () => o, nth: () => o, filter: () => o, last: () => o,
      innerText: async () => (typeof c.text === 'function' ? c.text() : c.text ?? ''), textContent: async () => c.text ?? '', evaluateAll: async () => c.data ?? [], evaluate: async () => c.data ?? [],
      isDisabled: async () => !!c.disabled, isVisible: async () => (c.count ?? 0) > 0, waitFor: async () => {}, check: async () => {}, isChecked: async () => true, fill: async () => {},
      getAttribute: async () => c.attr ?? null, click: async () => { urls.push(`click ${key}`); emit(cfg.onClick?.[key]); },
    }; return new Proxy(o, { get: (t, k) => (k in t ? t[k] : async () => {}) });
  };
  return {
    on: (ev, fn) => { if (ev === 'response') handlers.push(fn); }, goto: async (u) => { urls.push(u); emit(cfg.onGoto?.(u)); },
    locator: (s) => loc(s), getByRole: (r, o) => loc(`${r}:${o?.name}`), getByLabel: (n) => loc(`label:${n}`), getByText: (n) => loc(`text:${n}`),
    waitForTimeout: async () => {}, waitForLoadState: async () => {}, waitForFunction: async () => {}, screenshot: async () => {}, evaluate: async () => 0, urls,
  };
}
const body = (text) => ({ body: { text } });
const VALUE_KEY = 'button:/^(Calculate value|Edit value)/';

test('REQ-770: a body that says "table ... 50 ... from" no longer passes; each chip must cite its basis', async () => {
  const base = { '[data-run-box]': { count: 1 }, [VALUE_KEY]: { count: 1 }, 'dialog[open], [role="dialog"]': { count: 1 }, body: { text: 'table orders has 50 rows, taken from the data' } };
  const bad = await run('REQ-770', stub({ loc: { ...base, '[data-how-part] [data-chip], [data-deep-value] li': { data: ['1,000,000 customers', '$2 a year'] } } }));
  assert.equal(bad.ok, false); assert.match(bad.evidence, /NOT MET/);
  const none = await run('REQ-770', stub({ loc: base }));
  assert.equal(none.ok, false);
  const good = await run('REQ-770', stub({ loc: { ...base, '[data-how-part] [data-chip], [data-deep-value] li': { data: ['10,000 customers (count of rows in main.sales.orders)', '$2 a year (average of amount read from the data)'] } } }));
  assert.equal(good.ok, true, good.evidence);
});

const bigPages = (extra = {}) => (u) => {
  if (u.includes('#/review')) return [{ url: `${APP}/api/inspire/usecases`, body: JSON.stringify(Array.from({ length: extra.n ?? 529 }, (_, i) => ({ id: i }))) }];
  return [];
};
test('REQ-BIG-01: three screens with clean text but no Data groups / How to build read FAIL; all three reads pass', async () => {
  const base = { '[data-run-box]': { count: 1 }, body: { text: 'all fine' }, [VALUE_KEY]: { count: 1 }, 'dialog[open], [role="dialog"]': { count: 1 }, '[data-build-next-step]': { count: 1 }, '[data-step-go="how"]': { count: 1 } };
  const bad = await run('REQ-BIG-01', stub({ loc: base, onGoto: bigPages() }));
  assert.equal(bad.ok, false); assert.match(bad.evidence, /grouping\/profile|implement\/context/);
  const small = await run('REQ-BIG-01', stub({ loc: base, onGoto: bigPages({ n: 12 }), onClick: { [VALUE_KEY]: [{ url: `${APP}/api/grouping/profile`, body: '{}' }], 'undefined': [] } }));
  assert.equal(small.ok, false); assert.match(small.evidence, /12 use cases, not 529/);
  const good = await run('REQ-BIG-01', stub({ loc: base, onGoto: bigPages(), onClick: { [VALUE_KEY]: [{ url: `${APP}/api/grouping/profile`, body: '{}' }], '[data-step-go="how"]': [{ url: `${APP}/api/inspire/implement/context`, body: '{}' }, { url: `${APP}/api/inspire/implement/history`, body: '[]' }] } }));
  assert.equal(good.ok, true, good.evidence);
  const cap = await run('REQ-BIG-01', stub({ loc: { ...base, body: { text: 'Inline byte limit exceeded 26214400 bytes' } }, onGoto: bigPages(), onClick: { [VALUE_KEY]: [{ url: `${APP}/api/grouping/profile`, body: '{}' }], '[data-step-go="how"]': [{ url: `${APP}/api/inspire/implement/context`, body: '{}' }, { url: `${APP}/api/inspire/implement/history`, body: '[]' }] } }));
  assert.equal(cap.ok, false);
});

test('REQ-614: a listing with no asset at all and a folder called assets no longer passes; local copies fail; hardlinks to the cache pass', async () => {
  writeFileSync(LISTING, '11 1 100 /work/a/assets/readme.txt\n12 1 90 /work/b/assets/notes.txt\n');
  const none = await run('REQ-614', stub()); assert.equal(none.ok, false); assert.match(none.evidence, /holds no asset/);
  writeFileSync(LISTING, '5 2 1000 /cache/abc\n5 2 1000 /work/a/cli.zip\n9 1 1000 /work/b/cli.zip\n/cache/abc.zip\n');
  const local = await run('REQ-614', stub()); assert.equal(local.ok, false);
  writeFileSync(LISTING, '5 3 1000 /cache/cli.zip\n5 3 1000 /work/a/cli.zip\n5 3 1000 /work/b/cli.zip\n');
  const good = await run('REQ-614', stub()); assert.equal(good.ok, true, good.evidence);
});

test('REQ-AUD-03: writes into Inspire only is not enough; the matrix must be read, writes must target the Inspire database', async () => {
  const mon = { 'body': { text: 'Monitor: cust.sales.payroll cannot read this table' } };
  const reads = [{ user: 'u', statement: 'SELECT * FROM cust.sales.orders' }, { user: 'u', statement: 'SELECT * FROM vault.s.t' }];
  writeFileSync(HIST, JSON.stringify([{ user: 'u', statement: 'INSERT INTO main.inspire.log VALUES (1)' }]));
  const none = await run('REQ-AUD-03', stub({ loc: mon })); assert.equal(none.ok, false); assert.match(none.evidence, /never read/);
  writeFileSync(HIST, JSON.stringify([...reads, { user: 'u', statement: 'CREATE TABLE cust.sales.copy AS SELECT * FROM main.inspire.x' }, { user: 'u', statement: 'INSERT INTO main.inspire.log VALUES (1)' }]));
  const outside = await run('REQ-AUD-03', stub({ loc: mon })); assert.equal(outside.ok, false); assert.match(outside.evidence, /outside the Inspire database/);
  writeFileSync(HIST, JSON.stringify([...reads, { user: 'u', statement: 'INSERT INTO main.inspire.log VALUES (1)' }]));
  const silent = await run('REQ-AUD-03', stub({ loc: { body: { text: 'Monitor: all quiet' } } })); assert.equal(silent.ok, false); assert.match(silent.evidence, /silent empty/);
  const good = await run('REQ-AUD-03', stub({ loc: mon })); assert.equal(good.ok, true, good.evidence);
});

test('REQ-AUD-04: any permission-ish call is not the scan; /api/run/check at load with the missing grant card up front is', async () => {
  const START = 'button:Start New Discovery';
  const other = await run('REQ-AUD-04', stub({ loc: { [START]: { count: 1 }, body: { text: 'Runs' } }, onGoto: () => [{ url: `${APP}/api/permissions-info`, body: '{}' }] }));
  assert.equal(other.ok, false); assert.match(other.evidence, /never fired/);
  const check = { url: `${APP}/api/run/check`, method: 'POST', body: JSON.stringify({ permissions: [{ statements: ['GRANT USE CATALOG ON CATALOG vault TO `app`'] }] }) };
  const noCard = await run('REQ-AUD-04', stub({ loc: { [START]: { count: 1 }, body: { text: 'Runs' } }, onGoto: () => [check] }));
  assert.equal(noCard.ok, false); assert.match(noCard.evidence, /no Permission Required card/);
  const clean = await run('REQ-AUD-04', stub({ loc: { [START]: { count: 1 }, body: { text: 'Runs' } }, onGoto: () => [{ ...check, body: '{"permissions":[]}' }] }));
  assert.equal(clean.ok, false); assert.match(clean.evidence, /BLOCKED/);
  const good = await run('REQ-AUD-04', stub({ loc: { [START]: { count: 1 }, body: { text: 'Runs' }, '[data-permission-dialog]': { count: 1, text: 'Permission Required: GRANT USE CATALOG ON CATALOG vault' } }, onGoto: () => [check] }));
  assert.equal(good.ok, true, good.evidence);
});

test('REQ-AUD-06: reaching /api/defaults per token is not enough; each user must start a run and open the build', async () => {
  const real = global.fetch; const hits = [];
  const mk = (rerunStatus) => async (url, o) => { const u = new URL(url); hits.push(`${o?.headers?.Authorization} ${u.pathname}`);
    const status = u.pathname.endsWith('/rerun') && /tok-c/.test(o.headers.Authorization) ? rerunStatus : 200;
    const json = u.pathname.endsWith('/rerun') ? { run_id: 9 } : u.pathname === '/api/run/check' ? { permissions: [] } : { inspireDatabase: 'main.inspire', warehouseId: 'w' };
    return { status, text: async () => JSON.stringify(json), json: async () => json }; };
  const base = { '[data-run-box]': { count: 1 }, 'a:has-text("Open App")': { count: 1 }, body: { text: 'Review ok' } };
  try {
    global.fetch = mk(500); const bad = await run('REQ-AUD-06', stub({ loc: base })); assert.equal(bad.ok, false); assert.match(bad.evidence, /C: run did not start \(500\)/);
    global.fetch = mk(200); const noApp = await run('REQ-AUD-06', stub({ loc: { ...base, 'a:has-text("Open App")': { count: 0 } } })); assert.equal(noApp.ok, false); assert.match(noApp.evidence, /no Open App/);
    const card = await run('REQ-AUD-06', stub({ loc: { ...base, '[data-permission-dialog]': { count: 1, text: 'GRANT' } } })); assert.equal(card.ok, false); assert.match(card.evidence, /card shown but 0 grants/);
    const good = await run('REQ-AUD-06', stub({ loc: base })); assert.equal(good.ok, true, good.evidence);
  } finally { global.fetch = real; }
});

test('REQ-AUD-10: the word repair on the build page is not a heal; the runtime log line and a fixed page read are', async () => {
  const b = { '[data-build-log]': { count: 1, text: 'repair scheduled' }, body: { text: 'ok' }, 'a:has-text("Open App")': { count: 1, attr: 'https://mvp.test/' }, 'main.main': { count: 1 } };
  writeFileSync(APPLOG, 'started\n');
  const none = await run('REQ-AUD-10', stub({ loc: b })); assert.equal(none.ok, false); assert.match(none.evidence, /never asked the AI/);
  writeFileSync(APPLOG, '[APP-SELF-FIX FIRED] sql overview/main_kpis: [UNRESOLVED_COLUMN] cannot resolve amount_x\n');
  const page = (res) => (u) => (u.includes('#/overview') ? [{ url: 'https://mvp.test/api/page', method: 'POST', req: { page: 'overview' }, body: JSON.stringify(res) }] : []);
  const stuck = await run('REQ-AUD-10', stub({ loc: b, onGoto: page({ errors: { 'kpi:k1': 'boom' }, fixed: {} }) })); assert.equal(stuck.ok, false); assert.match(stuck.evidence, /still failing/);
  const good = await run('REQ-AUD-10', stub({ loc: b, onGoto: page({ errors: {}, fixed: { 'kpi:k1': 'sum(amount)' } }) })); assert.equal(good.ok, true, good.evidence);
});

test('REQ-648: the word Deferred in the body is not the tab; runs per domain, best aligned first, and tab counts after Run all selected are', async () => {
  let started = false;
  const row = (n, sig, top) => ({ name: `${n}. D${n}`, signal: sig, top, selected: true });
  const mk = (rows, after) => stub({ loc: {
    'button:Next': { count: 1 }, 'checkbox:cust.sales.orders': { count: 1 }, 'checkbox:cust.sales.items': { count: 1 }, '[data-domain]': { data: ['D1', 'D2', 'D3'], count: 3 }, '[data-run-row]': { data: rows, count: () => (started ? after.deferred : rows.length) },
    'checkbox:/^Run /': { data: 3, count: 3 }, '[data-run-mode=now]': { count: 1 }, '[data-run-mode=deferred]': { count: 2 }, '[data-wiz-start]': { count: 1, disabled: true, text: 'Run all 1 selected' },
    '[data-runs-tab=active]': { text: () => `Active (${started ? after.active : 1})` }, '[data-runs-tab=deferred]': { text: () => `Deferred (${started ? after.deferred : 0})` }, body: { text: 'Deferred Active' },
  } });
  const p1 = mk([row(1, '', false), row(2, '', false), row(3, '', false)], { active: 1, deferred: 0 });
  const wasClick = p1.locator; p1.locator = (s) => { const l = wasClick(s); if (s === '[data-wiz-start]') { const c = l.click; l.click = async () => { started = true; return c(); }; } return l; };
  const bad = await run('REQ-648', p1); assert.equal(bad.ok, false, bad.evidence); assert.match(bad.evidence, /NOT MET/);
  started = false;
  const p2 = mk([row(1, '9 signals', false), row(2, '5 signals', false), row(3, '2 signals', false)], { active: 2, deferred: 2 });
  const w = p2.locator; p2.locator = (s) => { const l = w(s); if (s === '[data-wiz-start]') { const c = l.click; l.click = async () => { started = true; return c(); }; } return l; };
  const good = await run('REQ-648', p2); assert.equal(good.ok, true, good.evidence);
});
