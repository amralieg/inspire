// d2 acceptance (REQ-587 W4, T-587-UI-04): the classification tree step. Expand catalog -> schema -> table, every node shows in/out and a
// reason, every excluded node its table count, an override updates "N in, M out, Overrides: K" at once, a 0-table business catalog warns,
// and the export lands in draft.tree. Written by the d2 planner; the d2 builder may not edit this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const t = (schema, name, inn, reason = 'Business table', extra = {}) => ({ level: 'table', name, fqn: `${schema}.${name}`, in: inn, reason, tables: 1, ...extra });
const RESULT = {
  partial: false,
  catalogs: [
    { level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 4, children: [
      { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 3, children: [
        t('main.sales', 'orders', true), t('main.sales', 'order_copy', false, 'Dev or test copy'), t('main.sales', 'mystery', true, 'unsure, kept', { unsure: true }),
      ] },
      { level: 'schema', name: 'audit', fqn: 'main.audit', kind: 'technical', in: false, reason: 'Technical schema', tables: 1, children: [
        t('main.audit', 'a1', false, 'Schema left out', { inherited: true }),
      ] },
    ] },
    { level: 'catalog', name: 'solo', fqn: 'solo', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 1, children: [
      { level: 'schema', name: 'logs', fqn: 'solo.logs', kind: 'technical', in: false, reason: 'Technical schema', tables: 1, children: [
        t('solo.logs', 'l1', false, 'Schema left out', { inherited: true }),
      ] },
    ] },
  ],
};
// The server asks about the picks only (backend d2ScopeClassify): the mock answers like it, keeping a pick, what is under it and its parents.
const narrow = (result, picks) => {
  if (!picks || !picks.length) return result;
  const go = (list) => (list || []).flatMap((n) => {
    if (picks.some((p) => n.fqn === p || n.fqn.startsWith(`${p}.`))) return [n];
    const kids = go(n.children);
    return kids.length ? [{ ...n, children: kids, tables: kids.reduce((sum, k) => sum + (k.level === 'table' ? 1 : Number(k.tables) || 0), 0) }] : [];
  });
  return { ...result, catalogs: go(result.catalogs) };
};
const mountOf = (result, seen = []) => (app) => app.post('/api/inspire/scope/classify', (req, res) => { seen.push(req.body); res.json(narrow(result, req.body.picks)); });
const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]/.test(line));

async function open(result = RESULT, seen = []) {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: mountOf(result, seen) });
  const step = ui.page.locator('[data-wiz-step="tree"]');
  await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
  return { ui, step };
}
// c27 sw1a (REQ-636, REQ-637, REQ-638, REQ-646): two lists side by side, Included and Excluded, each grouped by catalog
// (catalog > schema > table). Every item is [data-tree-item=<fqn>] with data-level and a [data-uc-icon] of its level, inside the
// [data-tree-group=<catalog>] of its catalog. A tick selects an item; "Exclude selected" / "Include selected" move the selected items; each
// list has its own Select all / Deselect all (selection). A schema or catalog item opens to its children with [data-tree-expand=<fqn>].
// Superseded (REQ-637): the single tree with In/Out ticks (T-587-UI-04 node checkboxes, RC2-W2-02 indeterminate tick) and the T-601-01 Out list.
const list = (step, side) => step.locator(`[data-tree-list="${side}"]`);
const item = (step, side, fqn) => list(step, side).locator(`[data-tree-item="${fqn}"]`);
const expand = (step, side, fqn) => list(step, side).locator(`[data-tree-expand="${fqn}"]`).click();
const move = async (step, side, fqns) => {
  for (const fqn of fqns) await list(step, side).getByRole('checkbox', { name: `Select ${fqn}`, exact: true }).check();
  await list(step, side).getByRole('button', { name: side === 'in' ? 'Exclude selected' : 'Include selected', exact: true }).click();
};
const itemsOf = (step, side) => list(step, side).locator('[data-tree-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')).sort());
const totalsOf = async (step) => (await step.locator('[data-tree-totals]').innerText()).trim();

test('REQ-636 REQ-646: both lists group schemas and tables under their catalog, each item with the icon of its level (fails on f5a780647)', async () => {
  const seen = [];
  const { ui, step } = await open(RESULT, seen);
  try {
    assert.equal(seen.length, 1, 'one classify request');
    assert.ok(seen[0].warehouse_id, 'the request names the warehouse');
    await expand(step, 'in', 'main.sales');
    assert.deepEqual(await itemsOf(step, 'in'), ['main', 'main.sales', 'main.sales.mystery', 'main.sales.orders', 'solo']);
    assert.deepEqual(await itemsOf(step, 'out'), ['main.audit', 'main.sales.order_copy', 'solo.logs'], 'Excluded lists the topmost left-out nodes');
    for (const side of ['in', 'out']) {
      const placed = await list(step, side).locator('[data-tree-item]').evaluateAll((els) => els.map((e) => ({
        fqn: e.getAttribute('data-tree-item'), level: e.getAttribute('data-level'),
        group: e.closest('[data-tree-group]')?.getAttribute('data-tree-group') || null,
        icon: e.querySelector('[data-uc-icon]')?.getAttribute('data-uc-icon') || null,
      })));
      for (const p of placed) {
        assert.equal(p.group, p.fqn.split('.')[0], `${side}: ${p.fqn} sits in the group of its catalog`);
        assert.equal(p.icon, p.level, `${side}: ${p.fqn} shows the ${p.level} icon`);
      }
    }
    assert.equal(await item(step, 'in', 'main').getAttribute('data-level'), 'catalog');
    assert.equal(await item(step, 'in', 'main.sales').getAttribute('data-level'), 'schema');
    assert.equal(await item(step, 'in', 'main.sales.orders').getAttribute('data-level'), 'table');
    assert.match(await item(step, 'out', 'main.audit').locator('[data-tree-reason]').innerText(), /Technical schema/);
    assert.match(await item(step, 'out', 'main.sales.order_copy').locator('[data-tree-reason]').innerText(), /Dev or test copy/);
    assert.match(await item(step, 'in', 'main.sales.mystery').locator('[data-tree-reason]').innerText(), /unsure, kept/, 'an unsure node is included and says so');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('REQ-637: Included and Excluded sit side by side; items move both ways, one or many, and the totals and the draft follow (fails on f5a780647)', async () => {
  const { ui, step } = await open();
  try {
    await ui.page.setViewportSize({ width: 1280, height: 800 });
    const a = await list(step, 'in').boundingBox();
    const b = await list(step, 'out').boundingBox();
    assert.ok(a && b, 'both lists show');
    assert.ok(Math.abs(a.y - b.y) < 4 && b.x >= a.x + a.width - 1, 'Excluded is to the right of Included, same top');
    assert.match(await list(step, 'in').innerText(), /Included/);
    assert.match(await list(step, 'out').innerText(), /Excluded/);
    assert.equal(await totalsOf(step), '2 in, 3 out, 0 changed by you');
    await move(step, 'out', ['main.sales.order_copy']);
    assert.equal(await totalsOf(step), '3 in, 2 out, 1 changed by you');
    assert.equal(await item(step, 'out', 'main.sales.order_copy').count(), 0, 'it left Excluded');
    await expand(step, 'in', 'main.sales');
    assert.equal(await item(step, 'in', 'main.sales.order_copy').count(), 1, 'it shows in Included');
    await move(step, 'in', ['main.sales.orders']);
    assert.equal(await totalsOf(step), '2 in, 3 out, 2 changed by you');
    const draft = await draftOf(ui.page);
    assert.deepEqual((draft.tree || []).map((e) => e.node).sort(), ['main.audit', 'main.sales.orders', 'solo.logs']);
    assert.equal(draft.tree.find((e) => e.node === 'main.sales.orders').overridden_by_user, true);
    assert.equal(await ui.page.locator('output[aria-label="Step ready"]').innerText(), 'yes');
    await move(step, 'out', ['main.audit', 'solo.logs']);
    assert.match(await totalsOf(step), /^4 in, 1 out/, 'two items moved in one click');
    await list(step, 'in').getByRole('button', { name: 'Select all', exact: true }).click();
    await list(step, 'in').getByRole('button', { name: 'Exclude selected', exact: true }).click();
    assert.match(await totalsOf(step), /^0 in, 5 out/);
    assert.deepEqual((await draftOf(ui.page)).tree.map((e) => e.node).sort(), ['main', 'solo'], 'a selected node under a selected catalog goes with it');
    await list(step, 'out').getByRole('button', { name: 'Select all', exact: true }).click();
    await list(step, 'out').getByRole('button', { name: 'Deselect all', exact: true }).click();
    assert.equal(await list(step, 'out').getByRole('button', { name: 'Include selected', exact: true }).isDisabled(), true, 'nothing selected, nothing to move');
    await list(step, 'out').getByRole('button', { name: 'Select all', exact: true }).click();
    await list(step, 'out').getByRole('button', { name: 'Include selected', exact: true }).click();
    assert.match(await totalsOf(step), /^4 in, 1 out/, 'the catalogs come back with what was in under them');
  } finally { await ui.close(); }
});

const TWO = { partial: false, catalogs: [
  { level: 'catalog', name: 'c', fqn: 'c', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 3, children: [
    { level: 'schema', name: 's1', fqn: 'c.s1', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: [t('c.s1', 't1', true), t('c.s1', 't2', true)] },
    { level: 'schema', name: 's2', fqn: 'c.s2', kind: 'business', in: true, reason: 'Business schema', tables: 1, children: [t('c.s2', 't3', true)] },
  ] },
] };
test('REQ-638: every excluded item says why; moving one left-out schema moves only it; nothing excluded says why in one line (fails on f5a780647)', async () => {
  const { ui, step } = await open();
  try {
    const reasons = await list(step, 'out').locator('[data-tree-item]').evaluateAll((els) => els.map((e) => (e.querySelector('[data-tree-reason]')?.textContent || '').trim()));
    assert.ok(reasons.length === 3 && reasons.every((r) => r.length > 0), 'each excluded item shows its reason');
    await move(step, 'out', ['main.audit']);
    assert.deepEqual(await itemsOf(step, 'out'), ['main.sales.order_copy', 'solo.logs'], 'only the clicked schema left Excluded');
    assert.equal(await item(step, 'in', 'main.audit').count(), 1);
  } finally { await ui.close(); }
  const two = await open(TWO);
  try {
    await move(two.step, 'in', ['c']);
    await expand(two.step, 'out', 'c');
    assert.match(await item(two.step, 'out', 'c.s2').locator('[data-tree-reason]').innerText(), /\S/, 'a schema out with its catalog says why');
    await move(two.step, 'out', ['c.s1']);
    assert.equal(await item(two.step, 'out', 'c.s2').count() + await item(two.step, 'out', 'c').count() > 0, true, 'Excluded is not emptied');
    assert.equal(await item(two.step, 'in', 'c.s1').count(), 1, 'the moved schema is Included');
    assert.equal(await item(two.step, 'in', 'c.s2').count(), 0, 'its sibling stays Excluded');
    assert.match(await totalsOf(two.step), /^2 in, 1 out/);
  } finally { await two.ui.close(); }
  const all = await open(TWO);
  try {
    const empty = list(all.step, 'out').locator('[data-tree-out-empty]');
    const text = (await empty.innerText()).trim();
    assert.match(text, /^Nothing is left out because \S.+/, 'it says why nothing is excluded');
    assert.doesNotMatch(text, /\n/, 'in one line');
  } finally { await all.ui.close(); }
});

test('T-587-UI-04: a business catalog left with 0 tables shows a warning that clears when a table is switched in (must-fail on the base)', async () => {
  const { ui, step } = await open();
  try {
    const warn = step.locator('[data-tree-warning]');
    assert.equal(await warn.count(), 1);
    assert.match(await warn.innerText(), /solo/);
    await expand(step, 'out', 'solo.logs');
    await move(step, 'out', ['solo.logs.l1']);
    assert.equal(await step.locator('[data-tree-warning]').count(), 0);
  } finally { await ui.close(); }
});

test('T-587-UI-04: a partial answer is labelled, and a failed request shows a plain message with Try again (must-fail on the base)', async () => {
  const { ui, step } = await open({ ...RESULT, partial: true, partial_note: 'Stopped after 90 seconds; 3 schemas are not classified yet.' });
  try {
    assert.match(await step.locator('[data-tree-partial]').innerText(), /Stopped after 90 seconds/);
  } finally { await ui.close(); }
  const bad = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', (_req, res) => res.status(502).json({ error: 'The model did not answer. Try again.' })) });
  try {
    const s = bad.page.locator('[data-wiz-step="tree"]');
    await s.getByRole('button', { name: 'Try again' }).waitFor({ timeout: 15000 });
    assert.match(await s.getByRole('alert').innerText(), /did not answer/);
  } finally { await bad.close(); }
});

test('RC1-W2-07: a catalog listed without its tables counts its table total in the header, and the warning agrees with the row', async () => {
  const bare = { partial: false, catalogs: [
    { level: 'catalog', name: 'bare_in', fqn: 'bare_in', env: 'prod', kind: 'business', in: true, reason: 'unsure, kept', tables: 2, children: [] },
    { level: 'catalog', name: 'bare_out', fqn: 'bare_out', env: 'dev', kind: 'business', in: false, reason: 'Dev or test copy', tables: 5, children: [] },
  ] };
  const { ui, step } = await open(bare);
  try {
    assert.equal((await step.locator('[data-tree-totals]').innerText()).trim(), '2 in, 5 out, 0 changed by you');
    assert.equal(await step.locator('[data-tree-warning]').count(), 0, 'a catalog whose row shows In, 2 tables has no 0-tables warning');
  } finally { await ui.close(); }
});

// RC2-W2-02, restated for REQ-637: an Included catalog or schema with some tables switched out shows how many of its tables are in.
test('RC2-W2-02: an Included catalog with some tables switched out shows its partial state (must-fail on the base)', async () => {
  const tt = (name) => t('c.s', name, true);
  const part = { partial: false, catalogs: [
    { level: 'catalog', name: 'c', fqn: 'c', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 3, children: [
      { level: 'schema', name: 's', fqn: 'c.s', kind: 'business', in: true, reason: 'Business schema', tables: 3, children: [tt('a'), tt('b'), tt('c')] },
    ] },
  ] };
  const { ui, step } = await open(part);
  try {
    const state = (fqn) => item(step, 'in', fqn).locator('[data-tree-state]').innerText();
    assert.doesNotMatch(await state('c'), /of 3/);
    await expand(step, 'in', 'c.s');
    await move(step, 'in', ['c.s.a']);
    assert.match(await state('c'), /2 of 3 tables/);
    assert.match(await state('c.s'), /2 of 3 tables/);
    assert.match(await item(step, 'out', 'c.s.a').locator('[data-tree-reason]').innerText(), /by you/);
    await move(step, 'out', ['c.s.a']);
    assert.doesNotMatch(await state('c'), /of 3/);
  } finally { await ui.close(); }
});

// REQ-602 / T-602-01: the Classify wait is a real progress bar with the time so far, never a fixed duration.
test('T-602-01: while Classify runs there is a progress bar and the time so far, and no "up to a minute" text (must-fail on the base)', async () => {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', () => {}) });
  try {
    const step = ui.page.locator('[data-wiz-step="tree"]');
    await step.getByRole('progressbar').waitFor({ timeout: 15000 });
    await step.locator('[data-busy-still]').waitFor({ timeout: 15000 });
    assert.match(await step.innerText(), /\d+ s so far/);
    assert.doesNotMatch(await step.innerText(), /minute/);
  } finally { await ui.close(); }
});

// REQ-602 / T-602-01 (c19_602): the Classify bar is a real count. The request carries a progress id; the step polls the progress of that
// id (GET /api/inspire/labels/progress, the launch labelling counter) and the bar shows done of total and moves as the server counts.
test('T-602-01: the Classify bar shows the server count, done of total, and it moves while the classification runs (fails on 0b97ccde9)', async () => {
  const bodies = [];
  const polled = [];
  let reads = 0;
  const mount = (app) => {
    app.post('/api/inspire/scope/classify', (req) => { bodies.push(req.body); });
    app.get('/api/inspire/labels/progress', (req, res) => {
      polled.push(String(req.query.session_id));
      reads += 1;
      res.json({ session_id: String(req.query.session_id), done: Math.min(reads, 3), total: 4, state: 'labelling' });
    });
  };
  const ui = await openUi('wizStep', {}, '&step=tree', { mount });
  try {
    const step = ui.page.locator('[data-wiz-step="tree"]');
    const bar = step.getByRole('progressbar');
    await until(async () => (await bar.count()) === 1 && (await bar.getAttribute('aria-valuemax')) === '4', 'the bar knows the total (4)', 15000);
    const first = Number(await bar.getAttribute('aria-valuenow'));
    await until(async () => Number(await bar.getAttribute('aria-valuenow')) > first, 'the bar moves as the server counts', 15000);
    assert.match(await step.innerText(), /\d of 4/, 'the count is written beside the bar');
    assert.equal(await step.locator('[data-busy-hint]').count(), 0, 'REQ-602: the wait shows no time hint');
    assert.doesNotMatch(await step.innerText(), /about a minute|takes a minute/i, 'REQ-602: no "takes a minute" text');
    assert.ok(bodies[0] && String(bodies[0].progress_id || '').length > 0, 'the classify request carries a progress id');
    assert.ok(polled.includes(String(bodies[0].progress_id)), 'the step polls the progress of that id');
  } finally { await ui.close(); }
});

// RC11-B2-01: with Let me choose the step lists only what was picked (a table, or a schema or catalog and what is under it), never the whole catalog.
test('RC11-B2-01: on the choose path Classify shows only the picked tables and counts only them', async () => {
  const seen = [];
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: mountOf(RESULT, seen), init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = { dataChoice: 'choose', chosen: ['main.sales.orders'] }; }) });
  try {
    const step = ui.page.locator('[data-wiz-step="tree"]');
    await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    assert.deepEqual(seen[0] && seen[0].picks, ['main.sales.orders'], 'the request carries the picks, so the server asks the model about them only');
    assert.equal(await step.locator('[data-tree-group="solo"]').count(), 0, 'a catalog with no pick is not listed');
    assert.equal(await step.locator('[data-tree-item="main.audit"]').count(), 0, 'a schema with no pick is not listed');
    await expand(step, 'in', 'main.sales');
    assert.equal(await item(step, 'in', 'main.sales.orders').count(), 1);
    assert.equal(await step.locator('[data-tree-item="main.sales.order_copy"]').count(), 0, 'a table that was not picked is not listed');
    assert.match((await step.locator('[data-tree-totals]').innerText()).trim(), /^1 in, 0 out/);
  } finally { await ui.close(); }
});

// c29 RC11K5-K00-01: a partial first answer is finished by follow-up calls on the nodes it left; the person ends with the full split.
test('RC11K5-K00-01: Classify calls again for the pending nodes (picks) until none is left, then drops the partial note', async () => {
  const seen = [];
  const pend = { ...t('main.sales', 'mystery', true, 'Not classified yet (time budget), kept'), pending: true };
  const first = { partial: true, partial_note: 'Stopped at the time budget (45 s). 0 schemas and 1 tables are not classified yet and are kept.', catalogs: [
    { level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 2, children: [
      { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: [t('main.sales', 'orders', true), pend] }] }] };
  const done = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', in: true, reason: 'x', tables: 1, children: [
    { level: 'schema', name: 'sales', fqn: 'main.sales', in: true, reason: 'x', tables: 1, children: [t('main.sales', 'mystery', false, 'Technical table')] }] }] };
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', (req, res) => { seen.push(req.body); res.json(seen.length === 1 ? first : done); }) });
  try {
    const step = ui.page.locator('[data-wiz-step="tree"]');
    await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    await until(async () => seen.length === 2, 'the step asks again for the rest', 15000);
    assert.deepEqual(seen[1].picks, ['main.sales.mystery'], 'the follow-up asks for the pending node only');
    await until(async () => (await step.locator('[data-tree-totals]').innerText()).startsWith('1 in, 1 out'), 'the rest is merged into the totals', 15000);
    assert.equal(await step.locator('[data-tree-partial]').count(), 0, 'nothing is left, so the partial note is gone');
  } finally { await ui.close(); }
});
test('REQ-649: with more than 100 tables the scope starts Excluded; ticking a catalog and Include selected includes every table under it', async () => {
  const left = (level, name, fqn, tables, children = []) => ({ level, name, fqn, in: false, reason: 'not sorted, left out', tables, children });
  const big = { partial: false, catalogs: [{ ...left('catalog', 'main', 'main', 101, [
    left('schema', 'sales', 'main.sales', 100, Array.from({ length: 100 }, (_, i) => left('table', `t${i}`, `main.sales.t${i}`, 1))),
    left('schema', 'hr', 'main.hr', 1, [left('table', 'p', 'main.hr.p', 1)]),
  ]), env: 'prod', kind: 'business' }] };
  const { ui, step } = await open(big);
  try {
    assert.ok((await totalsOf(step)).startsWith('0 in, 101 out'), 'the big scope starts Excluded');
    await move(step, 'out', ['main']);
    await until(async () => (await totalsOf(step)).startsWith('101 in, 0 out'), 'every table under the ticked catalog is Included', 15000);
  } finally { await ui.close(); }
});
