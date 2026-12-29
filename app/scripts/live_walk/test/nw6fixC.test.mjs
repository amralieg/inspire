import test from 'node:test';
import assert from 'node:assert/strict';

const L = (nodes) => ({
  count: async () => nodes.length,
  first: () => L(nodes.slice(0, 1)),
  nth: (i) => L(nodes.slice(i, i + 1)),
  innerText: async () => { if (!nodes[0]) throw new Error('no node'); return nodes[0].text ?? ''; },
  isDisabled: async () => !!nodes[0]?.disabled,
  isEnabled: async () => !nodes[0]?.disabled,
  isVisible: async () => !!nodes[0] && nodes[0].visible !== false,
  getAttribute: async (n) => nodes[0]?.attrs?.[n] ?? null,
  click: async () => { if (!nodes[0]) throw new Error('no node'); nodes[0].onClick?.(); },
  fill: async (v) => nodes[0].onFill?.(v),
  waitFor: async () => { if (!nodes[0]) throw new Error('timeout'); },
  locator: (sel, o) => L(nodes[0]?.kids?.[o?.hasText ? `${sel}|${o.hasText}` : sel] ?? []),
});
const lazy = (f) => new Proxy({}, { get: (_, k) => (...a) => (k === 'first' ? lazy(() => f().slice(0, 1)) : L(f())[k](...a)) });
const N = (text, extra = {}) => ({ text, ...extra });
const mkPage = (kids, extra = {}) => ({
  ...L([{ kids, text: '' }]), locator: (sel, o) => L(kids[o?.hasText ? `${sel}|${o.hasText}` : sel] ?? []),
  waitForTimeout: async () => { extra.tick?.(); }, waitForLoadState: async () => {}, goto: async () => {}, url: () => extra.url?.() ?? 'http://x/#/', context: () => extra.context, ...extra,
});

const lib = await import('../nw6libC.mjs');

test('REQ-272: enabled Load groups that lists nothing FAILs (old passed on /group/ in the dialog title)', async () => {
  const shown = [];
  const box = N('', { kids: { button: [N('Load groups')], '[data-load-group]': shown, '[data-load-groups-none]': [N('region has no groups in t.')] } });
  const d = mkPage({ '[data-load-groups]': [box] });
  const r = await lib.checkLoadGroups(d, d);
  assert.equal(r.ok, false); assert.match(r.evidence, /no group is listed/);
});
test('REQ-272: enabled Load groups that lists groups PASSes; disabled with no reason FAILs; disabled with reason PASSes', async () => {
  const shown = [];
  const box = N('', { kids: { button: [N('Load groups', { onClick: () => shown.push(N('EU')) })], '[data-load-group]': shown } });
  const d = mkPage({ '[data-load-groups]': [box] });
  assert.equal((await lib.checkLoadGroups(d, d)).ok, true);
  const mk = (why) => mkPage({ '[data-load-groups]': [N('', { kids: { button: [N('Load groups', { disabled: true })], '[data-load-groups-why]': why ? [N(why)] : [] } })] });
  assert.equal((await lib.checkLoadGroups(mk(''), mk(''))).ok, false);
  assert.equal((await lib.checkLoadGroups(mk('not read'), mk('not read'))).ok, true);
  assert.match((await lib.checkLoadGroups(mkPage({}), mkPage({}))).evidence, /^BLOCKED/);
});

function picker({ breakSchemaOff = false, wholeCatalog = false } = {}) {
  const st = { cat: false, sch: false, tab: false };
  const summary = () => (st.tab ? '1 table' : st.sch ? '1 schema' : st.cat ? '1 catalog' : '');
  const lists = [
    N('', { kids: { 'button[title]': [N('c1', { attrs: { title: 'c1' }, onClick: () => { st.cat = !st.cat; if (!st.cat) { st.sch = false; st.tab = false; } } })] } }),
    N('', { kids: { 'button[title]': [N('s1', { attrs: { title: 's1' }, onClick: () => { if (st.sch && breakSchemaOff) return; st.sch = !st.sch; } })] } }),
    N('', { kids: { 'button[title]:not([disabled])': [N('t1', { attrs: { title: 't1' }, onClick: () => { st.tab = true; } })] } }),
  ];
  const kids = {
    '[data-picker-list]': lists,
    'body': [N('', {})],
  };
  const page = {
    locator: (sel, o) => {
      if (sel === '[data-picker-list]') return Object.assign(L(lists), { nth: (i) => L([lists[i]]) });
      if (sel === '[data-scope-summary]') return L(summary() ? [N(summary())] : []);
      if (sel === '[data-scope-empty]') return L(summary() ? [] : [N('Nothing picked yet')]);
      if (sel === 'body') return L([N(wholeCatalog && st.sch ? 'The whole catalog c1 is in scope' : 'page')]);
      if (sel.startsWith('button[aria-label="Remove')) return L(st.sch ? [N('x')] : []);
      return L([]);
    },
    waitForTimeout: async () => {}, waitForLoadState: async () => {}, goto: async () => {},
  };
  return page;
}
test('REQ-283: whole schema, toggle off, base table counts are checked against the real basket', async () => {
  const r = await lib.checkWholeSchemaPick(picker());
  assert.equal(r.ok, true, r.evidence);
});
test('REQ-283: a schema that stays picked after toggle off FAILs; whole-catalog text FAILs', async () => {
  const r = await lib.checkWholeSchemaPick(picker({ breakSchemaOff: true }));
  assert.equal(r.ok, false); assert.match(r.evidence, /toggled off/);
  const w = await lib.checkWholeSchemaPick(picker({ wholeCatalog: true }));
  assert.equal(w.ok, false); assert.match(w.evidence, /whole catalog/);
});

function work({ reopen = 'Reopen', unassign = 'Unassign', pub = 'Data refreshed 1h ago · App published 2d ago', queue = 'Clear my queue', bulk = 'Resolve', drawer = true } = {}) {
  let picked = false;
  const kids = {
    '[data-row-reopen]': reopen ? [N(reopen)] : [], '[data-row-unassign]': unassign ? [N(unassign)] : [], '.fresh-pt': pub ? [N(pub)] : [],
    '[data-clear-queue]': queue ? [N(queue)] : [], '[data-act-all]': [N('Act on all 3', { onClick: () => { picked = true; } })],
    'tr:has([data-row-reopen]) .cell-t, tr:has([data-row-unassign]) .cell-t': [N('Row A', { onClick: () => {} })],
  };
  const page = { locator: (sel) => (sel === '[data-bulk="done"]' ? L(picked ? [N(bulk)] : []) : sel === 'dialog.drawer[open]' ? L(drawer ? [N('', { kids: { h2: [N('Row A')] } })] : []) : L(kids[sel] ?? [])), waitForTimeout: async () => {} };
  return page;
}
test('REQ-289: a wrong bulk label or missing App published line FAILs; the real labels PASS', async () => {
  assert.equal((await lib.checkWorkScreen(work({ bulk: 'Mark all as done' }))).ok, true);
  const bad = await lib.checkWorkScreen(work({ bulk: 'Resolve', pub: 'Data refreshed 1h ago' }));
  assert.equal(bad.ok, false); assert.match(bad.evidence, /Mark all as done/); assert.match(bad.evidence, /App published/);
});
test('REQ-289: no drawer after the row click FAILs; no closed row is BLOCKED, never PASS', async () => {
  const r = await lib.checkWorkScreen(work({ bulk: 'Mark all as done', drawer: false })); assert.equal(r.ok, false); assert.match(r.evidence, /no drawer/);
  const b = await lib.checkWorkScreen(work({ bulk: 'Mark all as done', reopen: '' })); assert.equal(b.ok, false); assert.match(b.evidence, /^BLOCKED: needs a closed row/);
});

test('REQ-310: no rows and no grant path FAILs even when the page text says "access"; a grant dialog PASSes', async () => {
  const mk = (kids) => ({ goto: async () => {}, waitForTimeout: async () => {}, locator: (s) => L(kids[s] ?? []) });
  const empty = await lib.checkGrantPath(mk({ main: [N('Request access later. No records yet.')] }), 'http://x');
  assert.equal(empty.ok, false); assert.match(empty.evidence, /no grant path/);
  assert.equal((await lib.checkGrantPath(mk({ '[data-permission-dialog]': [N('Permission Required')], '[data-request-access]': [N('Request access')] }), 'http://x')).ok, true);
  assert.equal((await lib.checkGrantPath(mk({ '[data-permission-dialog]': [N('Permission Required')] }), 'http://x')).ok, false);
  assert.equal((await lib.checkGrantPath(mk({ '[data-record], tbody tr': [N('r')] }), 'http://x')).ok, true);
});
test('REQ-310: without a second-user token the step is BLOCKED naming --user2-token', async () => {
  const { STEPS } = await import('../walknewwalk6.mjs');
  const s = STEPS.find((x) => x.req === 'REQ-310');
  const prev = process.env.WALK_APP;
  const r = await s.fn({ page: {} });
  assert.equal(r.ok, false); assert.match(r.evidence, /^BLOCKED: .*(--user2-token|published MVP)/);
  assert.equal(prev, process.env.WALK_APP);
});

function label({ summary = 'Region', disabled = false } = {}) {
  return { waitForTimeout: async () => {}, locator: (s) => L(s === '[data-use-case-label-text]' ? [N('', { disabled, onFill: () => {} })] : s === '[data-label-summary]' ? [N(summary)] : []) };
}
test('REQ-316: a label dropped with no row filter FAILs (old passed on /label/ in the label box itself)', async () => {
  const r = await lib.checkLabelBox(label({ summary: 'Off' })); assert.equal(r.ok, false); assert.match(r.evidence, /summary reads "Off"/);
  assert.equal((await lib.checkLabelBox(label())).ok, true);
  assert.equal((await lib.checkLabelBox(label({ disabled: true }))).ok, true);
  assert.match((await lib.checkLabelBox({ ...label(), locator: () => L([]) })).evidence, /^BLOCKED/);
});

const FIRED = '[DATA-FILTER-LABEL FIRED] 2 of 5 names carried the label "Acme" when generated; after the fix 5 of 5 carry it: 2 carried already, 3 asked again, 0 set directly, 0 renamed by the length check, 0 kept as you named them';
const LEN = '[NAME-LENGTH] 3 names over 12 words: re-asked 3, could not rename 0, shortened 0, kept 0 user-named';
test('REQ-318: FIRED and NAME-LENGTH with asked-again names changing PASS; names unchanged, missing lines and no re-ask are caught', () => {
  assert.equal(lib.checkLabelRun(`${FIRED}\n${LEN}`).ok, true);
  const same = FIRED.replace('after the fix 5 of 5', 'after the fix 2 of 5');
  assert.match(lib.checkLabelRun(`${same}\n${LEN}`).evidence, /no name changed/);
  assert.match(lib.checkLabelRun('FIRED NAME-LENGTH text only').evidence, /no \[DATA-FILTER-LABEL FIRED\] line/);
  const none = FIRED.replace('3 asked again', '0 asked again');
  assert.match(lib.checkLabelRun(`${none}\n${LEN.replace('re-asked 3', 're-asked 0')}`).evidence, /^BLOCKED: the run triggered no name re-ask/);
});
test('REQ-318: no --label-session is BLOCKED with the exact input', async () => {
  const { STEPS } = await import('../walknewwalk6.mjs');
  const r = await STEPS.find((x) => x.req === 'REQ-318').fn({ page: {} });
  assert.match(r.evidence, /^BLOCKED: needs .*--label-session/);
});

function wait(texts, { builtAt = texts.length, hiddenAll = false } = {}) {
  let i = 0;
  const d = { locator: (s, o) => {
    if (s === '[data-access-progress]') return L(i < builtAt && texts[Math.min(i, texts.length - 1)] != null ? [N(texts[Math.min(i, texts.length - 1)], { attrs: { 'aria-hidden': hiddenAll ? 'true' : 'false' } })] : []);
    if (s === 'button') return lazy(() => (i >= builtAt ? [N('All Good, Build it Now')] : []));
    return L([]);
  } };
  return { d, page: { waitForTimeout: async () => { i++; } } };
}
const T = (n) => `Checking the source tables, where results go and the App's access, ${n} s so far`;
test('REQ-324: a counting wait line naming the checks plus the Build button PASS; silent Checking access FAILs', async () => {
  const ok = wait([T(0), T(1), T(2), T(3)]); { const r0 = await lib.checkAccessWait(ok.d, ok.page); assert.equal(r0.ok, true, r0.evidence); }
  const silent = wait(['Checking access', 'Checking access', 'Checking access']); const r = await lib.checkAccessWait(silent.d, silent.page);
  assert.equal(r.ok, false); assert.match(r.evidence, /does not name the access checks/);
  const stuck = wait([T(0), T(0), T(0), T(0)]); assert.match((await lib.checkAccessWait(stuck.d, stuck.page)).evidence, /stuck at "0 s"/);
});
test('REQ-324: no Build button FAILs; checks too fast to sample are BLOCKED, not PASS', async () => {
  const w = wait([T(0), T(1), T(2)], { builtAt: 999 }); const r = await lib.checkAccessWait(w.d, w.page, { max: 5 });
  assert.equal(r.ok, false); assert.match(r.evidence, /no enabled/);
  const fast = wait([T(0)], { builtAt: 1 }); assert.match((await lib.checkAccessWait(fast.d, fast.page)).evidence, /^BLOCKED/);
});

function agent({ drawer, hash = '#/p?rec=f-1%20%7C%202024', key = 'f-1 | 2024', title = 'Franchise 3', body = 'Franchise 3\nStatus open' } = {}) {
  let url = 'http://x/#/agent';
  const card = N('', { attrs: { 'data-ticket': key }, kids: { '.agp-link': [N('Franchise 3', { onClick: () => { url = `http://x/${hash}`; } })] } });
  return { url: () => url, waitForTimeout: async () => {}, locator: (s) => L(s === '[data-ticket]' ? [card] : s === 'dialog.drawer[open]' && drawer !== false ? [N(body, { kids: { h2: [N(title)] } })] : []) };
}
test('REQ-343: a record panel with title and details PASSes; no drawer, wrong record or title only FAIL (old passed on any aside)', async () => {
  assert.equal((await lib.checkRecordLink(agent())).ok, true);
  assert.match((await lib.checkRecordLink(agent({ drawer: false }))).evidence, /no record panel/);
  assert.match((await lib.checkRecordLink(agent({ hash: '#/p?rec=other' }))).evidence, /did not route to its own record/);
  assert.match((await lib.checkRecordLink(agent({ body: 'Franchise 3' }))).evidence, /no details/);
  assert.match((await lib.checkRecordLink({ ...agent(), locator: () => L([]) })).evidence, /^BLOCKED/);
});

test('REQ-283: the walk step itself passes on the real picker and fails when the schema stays picked', async () => {
  const { STEPS } = await import('../walknewwalk6.mjs');
  const fn = STEPS.find((x) => x.req === 'REQ-283').fn;
  assert.equal((await fn({ page: picker() })).ok, true);
  assert.equal((await fn({ page: picker({ breakSchemaOff: true }) })).ok, false);
});
