import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-0860: a Start press that joined an earlier launch follows the joined session id, not the one its own page made', async () => {
  const bodies = [];
  const mount = (app) => app.post('/api/run', (req, res) => { bodies.push(req.body); res.json({ run_id: 951, session_id: '9051' }); });
  const ui = await openUi('launch', { catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders'] } }, '', { mount });
  const { page, pageErrors } = ui;
  try {
    await page.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="s"]').click();
    await page.locator('button[title="orders"]').click();
    await page.getByRole('button', { name: 'Start run' }).click();
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => bodies.length === 1);
    await page.getByLabel('Launched').filter({ hasText: '9051:951' }).waitFor({ timeout: 15000 });
    assert.notEqual(String(bodies[0].params['14_session_id']), '9051', 'the page made its own new session id');
    assert.deepEqual(pageErrors, []);
  } finally {
    await ui.close();
  }
});
