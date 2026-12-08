// REQ-664: a problem raised when Generate is pressed shows inside the Generate documents dialog (which stays open), not in a banner behind it.
// A run whose Documents folder has an empty user segment (/Users//...) is refused in the dialog with a plain message and no save call.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: '/Workspace/Users//inspire_out', output_language: 'English' } : s));

test('REQ-664: an empty user segment in the Documents folder is shown inside the dialog and nothing is saved', async () => {
  const saves = [];
  const mount = (app) => { app.post('/api/inspire/docs/save', (req, res) => { saves.push(req.body); res.json({ path: '/x', name: 'x' }); }); };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  const { page } = ui;
  try {
    await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
    await page.locator('[data-use-case-row]').first().getByRole('checkbox').check();
    await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
    const dialog = page.getByRole('dialog', { name: /Generate documents/ });
    await dialog.waitFor();
    for (let i = 0; i < 9 && (await dialog.getByRole('button', { name: /^Next/ }).count()); i += 1) await dialog.getByRole('button', { name: /^Next/ }).click();
    await dialog.getByRole('button', { name: /^✦?\s*Generate \d+ files?$/ }).click();
    const alert = dialog.locator('[data-docs-problem]');
    await alert.waitFor({ timeout: 10000 });
    assert.match(await alert.innerText(), /empty part/);
    assert.equal(saves.length, 0);
  } finally {
    await ui.close();
  }
});
