// RC7W-W1a-02: "Choose catalogs" under the whole Unity Catalog opens with nothing ticked and Next disabled until one is ticked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const NAMES = ['c1', 'c2', 'c3', 'c4', 'c5'];
const world = (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: NAMES.map((name) => ({ name, readable: true, inspire_readable: true })), truncated: false }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: NAMES.map((name) => ({ name, schemas: 1, tables: 2 })) }));
};

test('choose catalogs starts with none ticked', async () => {
  const ui = await openUi('wizStep', {}, '&step=data', { mount: world, init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = { dataChoice: 'find' }; }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="data"]');
    const group = step.getByRole('radiogroup', { name: 'Catalog scope' });
    await group.waitFor({ timeout: 15000 });
    await group.getByRole('radio', { name: /Choose catalogs/ }).click();
    const boxes = step.locator('[data-wiz-scope-catalog] input[type="checkbox"]');
    await boxes.nth(4).waitFor();
    assert.equal(await boxes.count(), 5);
    assert.equal(await step.locator('[data-wiz-scope-catalog] input:checked').count(), 0, 'nothing ticked');
    const ready = page.getByLabel('Step ready');
    assert.equal(await ready.innerText(), 'no', 'Next disabled');
    await boxes.first().check();
    assert.equal(await step.locator('[data-wiz-scope-catalog] input:checked').count(), 1);
    assert.equal(await ready.innerText(), 'yes', 'Next enabled');
  } finally { await ui.close(); }
});
