// c123b2 (REQ-637, REQ-638): "User input wins" on the Classify step while follow-up calls are still sorting pending nodes.
// A move the person makes before the rest is sorted stays where they put it: it reaches draft.tree, and a later answer never flips it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const t = (schema, name, inn, reason = 'Business table', extra = {}) => ({ level: 'table', name, fqn: `${schema}.${name}`, in: inn, reason, tables: 1, ...extra });
const pend = { ...t('main.sales', 'mystery', true, 'Not classified yet (time budget), kept'), pending: true };
const FIRST = { partial: true, partial_note: 'Stopped at the time budget. 1 tables are not classified yet and are kept.', catalogs: [
  { level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 3, children: [
    { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 3, children: [t('main.sales', 'orders', true), t('main.sales', 'items', true), pend] }] }] };
const DONE = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', in: true, reason: 'x', tables: 1, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', in: true, reason: 'x', tables: 1, children: [t('main.sales', 'mystery', false, 'Technical table')] }] }] };

const list = (step, side) => step.locator(`[data-tree-list="${side}"]`);
const expand = (step, side, fqn) => list(step, side).locator(`[data-tree-expand="${fqn}"]`).click();
const move = async (step, side, fqn) => {
  await list(step, side).getByRole('checkbox', { name: `Select ${fqn}`, exact: true }).check();
  await list(step, side).getByRole('button', { name: side === 'in' ? 'Exclude selected' : 'Include selected', exact: true }).click();
};
const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const itemsOf = (step, side) => list(step, side).locator('[data-tree-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')).sort());

// The first answer arrives at once; the follow-up for the pending node is held until the test lets it go.
async function openHeld() {
  let release;
  const gate = new Promise((r) => { release = r; });
  let calls = 0;
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', async (_req, res) => {
    calls += 1;
    if (calls === 1) { res.json(FIRST); return; }
    await gate;
    res.json(DONE);
  }) });
  const step = ui.page.locator('[data-wiz-step="tree"]');
  await step.locator('[data-tree-resting]').waitFor({ timeout: 15000 });
  await expand(step, 'in', 'main.sales');
  const finish = async () => { release(); await until(async () => (await step.locator('[data-tree-resting]').count()) === 0, 'the rest is sorted', 15000); };
  return { ui, step, finish };
}

test('REQ-637: a move made while the rest is still being sorted stays in draft.tree after the follow-up answer arrives (fails on origin/dev)', async () => {
  const { ui, step, finish } = await openHeld();
  try {
    await move(step, 'in', 'main.sales.orders');
    assert.ok((await draftOf(ui.page)).tree.some((e) => e.node === 'main.sales.orders'), 'the move is in the draft at once');
    await finish();
    const tree = (await draftOf(ui.page)).tree;
    const mine = tree.find((e) => e.node === 'main.sales.orders');
    assert.ok(mine && mine.overridden_by_user === true, 'the person\'s move is still in draft.tree after the merge');
    assert.ok(tree.some((e) => e.node === 'main.sales.mystery'), 'the node the classifier left out is excluded too');
    assert.deepEqual(await itemsOf(step, 'out'), ['main.sales.mystery', 'main.sales.orders']);
  } finally { await ui.close(); }
});

test('REQ-637 must-keep: with no move, the follow-up answer alone decides the exclusions', async () => {
  const { ui, step, finish } = await openHeld();
  try {
    await finish();
    assert.deepEqual((await draftOf(ui.page)).tree.map((e) => e.node), ['main.sales.mystery']);
    assert.deepEqual(await itemsOf(step, 'out'), ['main.sales.mystery'], 'an item the person never touched follows the classifier');
  } finally { await ui.close(); }
});

test('REQ-637 REQ-638: an item the person excluded and included again before it was sorted stays Included after the answer says out (fails on origin/dev)', async () => {
  const { ui, step, finish } = await openHeld();
  try {
    await move(step, 'in', 'main.sales.mystery');
    await move(step, 'out', 'main.sales.mystery');
    await finish();
    assert.deepEqual(await itemsOf(step, 'out'), [], 'the person put it back in, so it stays in Included');
    assert.ok((await itemsOf(step, 'in')).includes('main.sales.mystery'));
    assert.deepEqual((await draftOf(ui.page)).tree, []);
  } finally { await ui.close(); }
});

test('REQ-638 must-keep: an excluded item moved out by the person keeps its reason and stays listed after the answer', async () => {
  const { ui, step, finish } = await openHeld();
  try {
    await move(step, 'in', 'main.sales.mystery');
    await finish();
    const reason = await list(step, 'out').locator('[data-tree-item="main.sales.mystery"] [data-tree-reason]').innerText();
    assert.match(reason, /\S/, 'an excluded item says why');
    assert.deepEqual(await itemsOf(step, 'out'), ['main.sales.mystery']);
  } finally { await ui.close(); }
});

const READY_RESULT = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', in: true, reason: 'x', tables: 3, children: [
  { level: 'schema', name: 'sales', fqn: 'main.sales', in: true, reason: 'x', tables: 3, children: [t('main.sales', 'orders', true), t('main.sales', 'items', true), t('main.sales', 'mystery', false, 'Technical table')] }] }] };

test('REQ-1629: the draft carries the classification in the same commit that reports the step ready', async () => {
  let release;
  const gate = new Promise((r) => { release = r; });
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', async (_req, res) => { await gate; res.json(READY_RESULT); }) });
  try {
    await ui.page.evaluate(() => {
      window.__seen = [];
      const read = () => {
        const ready = document.querySelector('output[aria-label="Step ready"]')?.textContent;
        const draft = JSON.parse(document.querySelector('output[aria-label="Wizard draft"]')?.textContent || '{}');
        window.__seen.push({ ready, tree: Array.isArray(draft.tree) ? draft.tree.length : -1, hasResult: Boolean(draft.treeResult) });
      };
      new MutationObserver(read).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    release();
    await until(async () => (await ui.page.locator('output[aria-label="Step ready"]').innerText()) === 'yes', 'the step reports ready', 15000);
    const seen = await ui.page.evaluate(() => window.__seen);
    const firstReady = seen.find((s) => s.ready === 'yes');
    assert.ok(firstReady, 'ready was observed');
    assert.ok(firstReady.hasResult && firstReady.tree > 0, 'the first render that says ready already holds the draft: ' + JSON.stringify(firstReady));
  } finally { await ui.close(); }
});

test('REQ-1629: setDraft carries the classification before onReady(true) is called', async () => {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', (_req, res) => res.json(READY_RESULT)) });
  try {
    await until(async () => (await ui.page.locator('output[aria-label="Step ready"]').innerText()) === 'yes', 'the step reports ready', 15000);
    const order = await ui.page.evaluate(() => window.__order);
    const firstReady = order.indexOf('ready');
    assert.ok(firstReady > 0, 'onReady(true) was called after something: ' + order.join(','));
    assert.ok(order.slice(0, firstReady).includes('draft'), 'the draft was written before onReady(true): ' + order.join(','));
  } finally { await ui.close(); }
});
