import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const t = (schema, name, inn) => ({ level: 'table', name, fqn: `${schema}.${name}`, in: inn, reason: 'r', tables: 1 });
const cat = (name, inn, schemas) => ({ level: 'catalog', name, fqn: name, env: 'prod', kind: 'business', in: inn, reason: 'r', tables: 2, children: schemas });
const sch = (c, name, inn) => ({ level: 'schema', name, fqn: `${c}.${name}`, kind: 'business', in: inn, reason: 'r', tables: 1, children: [t(`${c}.${name}`, 't1', inn)] });
const RESULT = { partial: false, catalogs: [
  cat('alpha', true, [sch('alpha', 'one', true), sch('alpha', 'two', true)]),
  cat('beta', true, [sch('beta', 'one', true), sch('beta', 'two', true)]),
] };
const mount = (app) => app.post('/api/inspire/scope/classify', (req, res) => res.json(RESULT));
const list = (step, side) => step.locator(`[data-tree-list="${side}"]`);
const items = (step, side) => list(step, side).locator('[data-tree-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-tree-item')));

test('REQ-637: ticking several schemas and pressing Exclude selected moves them all to Excluded, and Include selected moves them back', async () => {
  const ui = await openUi('wizStep', {}, '&step=tree', { mount });
  const step = ui.page.locator('[data-wiz-step="tree"]');
  try {
    await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    const inList = list(step, 'in');
    const outList = list(step, 'out');
    assert.ok((await items(step, 'in')).includes('alpha.one'));
    assert.deepEqual(await items(step, 'out'), []);
    const exclude = inList.getByRole('button', { name: 'Exclude selected', exact: true });
    assert.equal(await exclude.isDisabled(), true, 'nothing ticked, nothing to move');
    await inList.getByLabel('Select alpha.one', { exact: true }).check();
    await inList.getByLabel('Select beta.two', { exact: true }).check();
    await exclude.click();
    const out = await items(step, 'out');
    assert.ok(out.includes('alpha.one') && out.includes('beta.two'), `Excluded holds both moved schemas: ${out}`);
    const inn = await items(step, 'in');
    assert.ok(!inn.includes('alpha.one') && !inn.includes('beta.two'), 'the moved schemas left Included');
    assert.ok(inn.includes('alpha.two') && inn.includes('beta.one'), 'untouched schemas stay in Included');
    const include = outList.getByRole('button', { name: 'Include selected', exact: true });
    await outList.getByRole('button', { name: 'Select all', exact: true }).click();
    await include.click();
    assert.deepEqual((await items(step, 'out')).filter((f) => /^(alpha|beta)\.(one|two)$/.test(f)), []);
    const back = await items(step, 'in');
    for (const f of ['alpha.one', 'alpha.two', 'beta.one', 'beta.two']) assert.ok(back.includes(f), `${f} is back in Included`);
  } finally { await ui.close(); }
});
