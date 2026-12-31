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
  const watch = () => ui.page.evaluate(() => { window.__atGone = null; new MutationObserver(() => { if (window.__atGone === null && !document.querySelector('[data-tree-resting]')) window.__atGone = document.querySelector('output[aria-label="Wizard draft"]').innerText; }).observe(document.body, { childList: true, subtree: true, characterData: true }); });
  return { ui, step, finish, watch, release };
}

test('REQ-637: the draft already holds the follow-up answer in the commit that removes the sorting note', async () => {
  const { ui, step, watch, release } = await openHeld();
  try {
    await move(step, 'in', 'main.sales.orders');
    await watch();
    release();
    await until(async () => (await ui.page.evaluate(() => window.__atGone)) !== null, 'the sorting note is gone', 15000);
    const tree = JSON.parse(await ui.page.evaluate(() => window.__atGone)).tree;
    assert.ok(tree.some((e) => e.node === 'main.sales.mystery'), 'the node the classifier left out is in draft.tree at that commit');
    assert.ok(tree.some((e) => e.node === 'main.sales.orders' && e.overridden_by_user === true), 'the move is still there');
  } finally { await ui.close(); }
});
