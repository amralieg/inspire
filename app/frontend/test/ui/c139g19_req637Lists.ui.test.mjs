// REQ-637 (c139g19): Classify shows two lists next to one another, Included and Excluded, each grouped by catalog, each with its own Select all / Deselect all.
// Renders the real step. Must-keep: side by side, Select all ticks only its own list. Must-fail: the same judge catches stacked lists and a bulk button that reaches the other list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const t = (schema, name, inn) => ({ level: 'table', name, fqn: `${schema}.${name}`, in: inn, reason: 'r', tables: 1 });
const cat = (name, inn, schemas) => ({ level: 'catalog', name, fqn: name, env: 'prod', kind: 'business', in: inn, reason: 'r', tables: 1, children: schemas });
const sch = (c, name, inn) => ({ level: 'schema', name, fqn: `${c}.${name}`, kind: 'business', in: inn, reason: 'r', tables: 1, children: [t(`${c}.${name}`, 't1', inn)] });
const RESULT = { partial: false, catalogs: [
  cat('alpha', true, [sch('alpha', 'one', true), sch('alpha', 'two', false)]),
  cat('beta', true, [sch('beta', 'one', true), sch('beta', 'two', false)]),
] };
const mount = (app) => app.post('/api/inspire/scope/classify', (req, res) => res.json(RESULT));

async function open() {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount });
  const step = ui.page.locator('[data-wiz-step="tree"]');
  await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
  return { ui, step };
}
const list = (step, side) => step.locator(`[data-tree-list="${side}"]`);
const ticked = (step, side) => list(step, side).locator('input[type="checkbox"]').evaluateAll((els) => els.filter((e) => e.checked).length);
// The judge: returns what is wrong with the rendered lists (empty = fine).
async function judge(step) {
  const problems = [];
  const a = await list(step, 'in').boundingBox();
  const b = await list(step, 'out').boundingBox();
  if (!a || !b) return ['a list is missing'];
  if (!(b.x >= a.x + a.width - 1) || Math.abs(a.y - b.y) > 4) problems.push('Included and Excluded are not side by side');
  const heads = [await list(step, 'in').locator('h3').innerText(), await list(step, 'out').locator('h3').innerText()];
  if (!/^Included/.test(heads[0]) || !/^Excluded/.test(heads[1])) problems.push(`headings are ${heads.join(' | ')}`);
  for (const side of ['in', 'out']) {
    if (!(await list(step, side).locator('[data-tree-group]').count())) problems.push(`${side} has no catalog group`);
    for (const name of ['Select all', 'Deselect all']) {
      if ((await list(step, side).getByRole('button', { name, exact: true }).count()) !== 1) problems.push(`${side} lacks its own ${name}`);
    }
  }
  return problems;
}

test('REQ-637 must-keep: Included and Excluded sit side by side, grouped by catalog, and each Select all / Deselect all touches only its own list', async () => {
  const { ui, step } = await open();
  try {
    await ui.page.setViewportSize({ width: 1440, height: 900 });
    assert.deepEqual(await judge(step), []);
    assert.equal(await list(step, 'in').locator('[data-tree-group]').count(), 2, 'Included has one group per catalog');
    await list(step, 'in').getByRole('button', { name: 'Select all', exact: true }).click();
    assert.ok((await ticked(step, 'in')) > 0, 'Select all in Included ticks its items');
    assert.equal(await ticked(step, 'out'), 0, 'Excluded stays unticked');
    await list(step, 'in').getByRole('button', { name: 'Deselect all', exact: true }).click();
    assert.equal(await ticked(step, 'in'), 0);
    await list(step, 'out').getByRole('button', { name: 'Select all', exact: true }).click();
    assert.ok((await ticked(step, 'out')) > 0);
    assert.equal(await ticked(step, 'in'), 0, 'Included stays unticked');
  } finally { await ui.close(); }
});

test('REQ-637 must-fail: stacked lists and a missing per-list button are caught', async () => {
  const { ui, step } = await open();
  try {
    await ui.page.setViewportSize({ width: 1440, height: 900 });
    await ui.page.addStyleTag({ content: '[data-tree-lists]{display:block !important}' });
    assert.ok((await judge(step)).some((p) => /not side by side/.test(p)), 'stacked lists caught');
    await ui.page.addStyleTag({ content: '[data-tree-lists]{display:grid !important}' });
    await list(step, 'out').getByRole('button', { name: 'Deselect all', exact: true }).evaluate((el) => el.remove());
    assert.ok((await judge(step)).some((p) => /lacks its own Deselect all/.test(p)), 'missing button caught');
  } finally { await ui.close(); }
});
