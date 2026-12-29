import test from 'node:test';
import assert from 'node:assert/strict';

process.argv.push('--session', 'S1', '--uc', 'U1', '--mvp-app', 'http://mvp.test/', '--refused-table', 'c.s.t');
const { STEPS } = await import('../walknewwalk6.mjs');
const { applyExpected } = await import('../rowwalk.mjs');
const run = (req, page) => STEPS.find((s) => s.req === req).fn({ page, vp: 'desktop' });
const key = (x) => (x instanceof RegExp ? x.source : x);

const L = (o = {}) => {
  const k = o.k || {};
  const l = {
    first: () => l, last: () => l, nth: () => l, or: () => l, filter: () => l,
    locator: (s) => k[s] || L(),
    getByRole: (r, x) => k[`${r}:${key(x?.name)}`] || L(),
    getByText: () => L(),
    getByLabel: (n) => k[`label:${key(n)}`] || L(),
    count: async () => o.n ?? (o.on ? 1 : 0),
    innerText: async () => (typeof o.t === 'function' ? o.t() : o.t ?? ''), allInnerTexts: async () => o.ts ?? [],
    inputValue: async () => (o.v ? o.v() : ''), fill: async (x) => o.set?.(x),
    click: async () => o.click?.(), check: async () => o.check?.(true), uncheck: async () => o.check?.(false),
    isVisible: async () => false, blur: async () => {}, waitFor: async () => {}, evaluate: async () => undefined,
    isDisabled: async () => (o.dis ? o.dis() : false), isEnabled: async () => !(o.dis ? o.dis() : false),
    getAttribute: async (n) => o.attr?.[n] ?? null, boundingBox: async () => o.box ?? null,
  };
  return l;
};
const stub = (k = {}, ev = () => undefined) => {
  const handlers = {};
  const p = {
    ...L({ k, on: true }),
    goto: async () => {}, waitForLoadState: async () => {}, waitForTimeout: async () => {}, waitForFunction: async () => {},
    evaluate: async (f, arg) => ev(arg, String(f)), route: async () => {}, keyboard: { press: async () => {} }, url: () => 'x',
    on: (e, fn) => { (handlers[e] ||= []).push(fn); },
    emit: async (e, x) => { for (const fn of handlers[e] || []) await fn(x); },
  };
  return p;
};
const json = (v) => ({ status: 200, json: v });

function mvpFixture({ ack, noticeShown, openDisabledBeforeTick = true }) {
  const state = { ticked: false };
  const dis = () => openDisabledBeforeTick && !state.ticked;
  const dlg = L({ on: true, t: 'This is an MVP. It is not for production use. I understand', k: {
    '[data-mvp-text]': L({ on: true, t: 'It is not for production use' }),
    '[data-mvp-open]': L({ on: true, dis }),
    '[data-mvp-ack]': L({ on: true, check: (v) => { state.ticked = v; } }),
  } });
  const notice = L({ n: noticeShown ? 1 : 0, t: 'This is an MVP. It is not for production use.', k: { '[data-mvp-continue]': L({ on: true, dis: () => false }), '[data-mvp-ack]': L({ on: true }) } });
  return stub({
    'button:Open MVP': L({ on: true }), '[data-mvp-agreement]': dlg, '[data-mvp-notice]': notice,
    '[data-mvp-badge]': L({ on: true, attr: { title: 'This is an MVP' } }),
  }, (arg) => (arg === './api/mvp/ack' ? json({ acknowledged: ack }) : null));
}

test('REQ-1581: asks the MVP notice per user, gates Open on the tick', async () => {
  const ok = await run('REQ-1581', mvpFixture({ ack: true, noticeShown: false }));
  assert.equal(ok.ok, true, ok.evidence);
  const never = await run('REQ-1581', mvpFixture({ ack: false, noticeShown: false }));
  assert.equal(never.ok, false); assert.match(never.evidence, /acknowledged=false but the first-open notice is not shown/);
  const again = await run('REQ-1581', mvpFixture({ ack: true, noticeShown: true }));
  assert.equal(again.ok, false); assert.match(again.evidence, /acknowledged=true but the first-open notice is shown/);
  const active = await run('REQ-1581', mvpFixture({ ack: true, noticeShown: false, openDisabledBeforeTick: false }));
  assert.equal(active.ok, false); assert.match(active.evidence, /active before the box is ticked/);
});

function runsFixture({ newProfile, newSession = true }) {
  let clicked = false;
  const before = [{ session_id: '10', profile_id: 'p1' }];
  const after = newSession ? [...before, { session_id: '11', profile_id: newProfile }] : before;
  const btn = L({ on: true, click: () => { clicked = true; } });
  return stub({ 'button:Run again': btn, '[data-run-row="plan1"]': L({ on: true, k: { 'button:Run again': btn } }) }, (arg) => {
    if (arg === '/api/defaults') return json({ inspireDatabase: 'c.s', warehouseId: 'w' });
    if (String(arg).startsWith('/api/inspire/runplans')) return json({ runs: [{ plan_id: 'plan1', session_id: '10', status: 'failed' }] });
    if (String(arg).startsWith('/api/inspire/sessions')) return json({ sessions: clicked ? after : before });
    return null;
  });
}
test('REQ-1595: the new session carries the source run profile link', async () => {
  const ok = await run('REQ-1595', runsFixture({ newProfile: 'p1' }));
  assert.equal(ok.ok, true, ok.evidence);
  const lost = await run('REQ-1595', runsFixture({ newProfile: '' }));
  assert.equal(lost.ok, false); assert.match(lost.evidence, /has profile "none", the source run has "p1"/);
  const other = await run('REQ-1595', runsFixture({ newProfile: 'p9' }));
  assert.equal(other.ok, false); assert.match(other.evidence, /has profile "p9"/);
  const none = await run('REQ-1595', runsFixture({ newSession: false }));
  assert.equal(none.ok, false); assert.match(none.evidence, /created no new session/);
});

const relFixture = (rows) => stub({ '[data-data-management]': L({ on: true }), '[data-section="relationships"]': L({ on: true }) }, (arg, src) => (src.includes('relationships') ? rows : null));
test('REQ-1609: Relationships labels show catalog.schema.table across catalogs', async () => {
  const full = [{ title: 'a.s.orders', text: 'a.s.orders' }, { title: 'b.s.items', text: 'b.s.items' }];
  const ok = await run('REQ-1609', relFixture(full));
  assert.equal(ok.ok, true, ok.evidence);
  const short = await run('REQ-1609', relFixture([{ title: 'a.s.orders', text: 'orders' }, { title: 'b.s.items', text: 'items' }]));
  assert.equal(short.ok, false); assert.match(short.evidence, /labels not catalog\.schema\.table across catalogs: orders/);
  const one = await run('REQ-1609', relFixture([{ title: 'a.s.orders', text: 'orders' }, { title: 'a.s.items', text: 'items' }]));
  assert.match(one.evidence, /^BLOCKED: tables of one catalog only/);
});

function labelFixture(summaryOf) {
  const st = { v: '' };
  const box = L({ on: true, v: () => st.v, set: (x) => { st.v = x; } });
  return stub({ '[data-use-case-label-text]': box, 'label:Use case label': box, '[data-label-summary]': L({ on: true, t: () => summaryOf(st.v) }) });
}
test('REQ-1611: the label renders as typed with the middle star kept', async () => {
  const ok = await run('REQ-1611', labelFixture((v) => v));
  assert.equal(ok.ok, true, ok.evidence);
  const dropped = await run('REQ-1611', labelFixture((v) => v.replace('*', '')));
  assert.equal(dropped.ok, false); assert.match(dropped.evidence, /label rendered "SalesWest" not "Sales\*West"/);
  const none = await run('REQ-1611', stub({ '[data-use-case-label-text]': L({ on: true, v: () => 'Sales*West', set: () => {} }) }));
  assert.equal(none.ok, false); assert.match(none.evidence, /no rendered label summary/);
});

function wizardFixture({ refusals = 1, dialogs = 1, lines = [], answers = [] }) {
  const p = stub({
    '[data-permission-dialog]': L({ n: dialogs, k: { '[data-request-access]': L({ on: true }) } }),
    '[data-wiz-check]': L({ ts: lines }), '[role="alert"]:not([data-permission-dialog] *)': L({ ts: [] }),
    'checkbox:c.s.t': L({ on: true, check: async () => {
      for (let i = 0; i < refusals; i++) await p.emit('response', { url: () => 'http://a/api/run/check', status: () => 403 });
      for (const a of answers) await p.emit('response', { url: () => 'http://a/api/access-request/check', status: () => 200, json: async () => a });
    } }),
  });
  return p;
}
test('REQ-1628: a 403 run check raises exactly one error and declares the 403', async () => {
  const s = STEPS.find((x) => x.req === 'REQ-1628');
  assert.deepEqual(s.expectedBad, ['403 POST /api/run/check']);
  const seen = applyExpected({ badResponses: ['403 POST /api/run/check'], consoleErrors: ['Failed to load resource: the server responded with a status of 403 ()'], pageErrors: [] }, s.expectedBad);
  assert.deepEqual([seen.badResponses, seen.consoleErrors], [[], []]);
  const ok = await run('REQ-1628', wizardFixture({}));
  assert.equal(ok.ok, true, ok.evidence);
  const two = await run('REQ-1628', wizardFixture({ dialogs: 2 }));
  assert.equal(two.ok, false); assert.match(two.evidence, /2 Permission Required dialogs/);
  const twice = await run('REQ-1628', wizardFixture({ refusals: 2 }));
  assert.equal(twice.ok, false); assert.match(twice.evidence, /refused 2 times/);
  const line = await run('REQ-1628', wizardFixture({ lines: ['Permission required'] }));
  assert.equal(line.ok, false); assert.match(line.evidence, /second error is shown/);
});

test('REQ-315: Request access is offered to an owner email, not any "@"', async () => {
  const s = STEPS.find((x) => x.req === 'REQ-315');
  assert.deepEqual(s.expectedBad, ['403 POST /api/run/check']);
  const ok = await run('REQ-315', wizardFixture({ answers: [{ offered: true, destinations: ['owner@corp.com'], reason: '' }] }));
  assert.equal(ok.ok, true, ok.evidence);
  const id = await run('REQ-315', wizardFixture({ answers: [{ offered: true, destinations: ['the owner of table c.s.t'], reason: '' }] }));
  assert.equal(id.ok, false); assert.match(id.evidence, /destinations are not owner emails/);
  const no = await run('REQ-315', wizardFixture({ answers: [{ offered: false, destinations: [], reason: 'no destination' }] }));
  assert.equal(no.ok, false); assert.match(no.evidence, /Request access not offered/);
});

const askFixture = (m) => stub({ '[data-ask]': L({ on: true }) }, (arg, src) => (src.includes('aside.genie') ? m : null));
test('REQ-168: title keeps width and the left column stays readable with Ask open', async () => {
  const ok = await run('REQ-168', askFixture({ width: 700, lines: 1, left: 1000, side: true }));
  assert.equal(ok.ok, true, ok.evidence);
  const sliver = await run('REQ-168', askFixture({ width: 40, lines: 14, left: 1000, side: true }));
  assert.equal(sliver.ok, false); assert.match(sliver.evidence, /40px wide/);
  const narrow = await run('REQ-168', askFixture({ width: 600, lines: 1, left: 200, side: true }));
  assert.equal(narrow.ok, false); assert.match(narrow.evidence, /left column is 200px/);
  const gone = await run('REQ-168', askFixture(null));
  assert.match(gone.evidence, /^BLOCKED: the built App page has no title/);
});

const G = (priv, who, obj = 'c.s.t') => `GRANT ${priv} ON TABLE \`c\`.\`s\`.\`${obj.split('.')[2]}\` TO \`${who}\``;
const grantFixture = (by) => stub({
  '[data-asset-facts="app"]': L({ on: true }), '[data-app-reads-primary="copy"]': L({ on: true }), '[data-app-reads-choice="check"]': L({ on: true }),
  '[role=dialog]': L({ on: true }),
}, (arg) => (typeof arg === 'string' ? by[arg] || [] : null));
const surfaces = ['[data-permission-dialog] [data-permission-statements]', '[data-asset-facts="app"]', '[data-app-read]', '[data-app-read], [data-permission-dialog] [data-permission-statements]', '[role=dialog] ul[aria-label^="Grant"]'];
const fill = (lists) => Object.fromEntries(surfaces.map((s, i) => [s, lists[i]]));
test('REQ-173: every surface shows the same grant list, only principals differ', async () => {
  const base = [G('SELECT', 'sp'), G('READ METADATA', 'sp')];
  const ok = await run('REQ-173', grantFixture(fill([base, base, base, base, [G('SELECT', 'me'), G('READ METADATA', 'me')]])));
  assert.equal(ok.ok, true, ok.evidence);
  const missing = await run('REQ-173', grantFixture(fill([base, base, base, base, [G('SELECT', 'sp')]])));
  assert.equal(missing.ok, false); assert.match(missing.evidence, /grant lists differ/);
  const empty = await run('REQ-173', grantFixture(fill([base, base, [], base, base])));
  assert.match(empty.evidence, /^BLOCKED: no grant list on: card/);
});

const filterFixture = ({ text = 'Search column names', alerts = 0, loading = 0, hits = 2, none = 0 }) => stub({
  '[data-data-management]': L({ on: true }),
  '[data-column-search]': L({ on: true, t: text, k: { 'label:Search column names': L({ on: true }), '[role="alert"]': L({ n: alerts }), '[data-search-loading]': L({ n: loading }), '[data-column-hit]': L({ n: hits }), '[data-search-none]': L({ n: none }) } }),
  body: L({ t: 'column column' }),
});
test('REQ-180: Data Filters load columns with no information_schema error', async () => {
  const ok = await run('REQ-180', filterFixture({}));
  assert.equal(ok.ok, true, ok.evidence);
  const red = await run('REQ-180', filterFixture({ text: 'Table c.information_schema.columns does not exist', alerts: 1, hits: 0 }));
  assert.equal(red.ok, false); assert.match(red.evidence, /red information_schema error shown/);
  const silent = await run('REQ-180', filterFixture({ hits: 0, none: 0 }));
  assert.equal(silent.ok, false); assert.match(silent.evidence, /neither columns nor a no-match line/);
});
