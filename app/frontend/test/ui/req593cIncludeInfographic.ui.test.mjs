// REQ-593c (Amr 29 Nov: the person can include the infographic page in the generated PDF, on by default): the PDF layout step of Strategy Docs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: '/Workspace/Users/me@example.com/inspire_out', output_language: 'English' } : s));
const PICKED = ['Predict churn', 'Score upsell'];
const mount = (app) => {
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
  app.post('/api/inspire/docs/save', (req, res) => res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 }));
  app.get('/api/workspace/list', (_req, res) => res.json({ files: [] }));
};
const currentPage = (dialog) => dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
const toStep = async (dialog, id) => { for (let i = 0; i < 9 && (await currentPage(dialog)) !== id; i += 1) await dialog.getByRole('button', { name: /^Next/ }).click(); };

test('REQ-593c: the PDF layout step offers an Include infographic page switch, on by default, and the person can turn it off and on', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
    for (const n of PICKED) await page.getByRole('checkbox', { name: `Select ${n}`, exact: true }).check();
    await page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Strategy Docs/ }).click();
    const dialog = page.getByRole('dialog', { name: /Strategy Docs/ });
    await dialog.waitFor();
    await toStep(dialog, 'lay_pdf');
    assert.equal(await currentPage(dialog), 'lay_pdf', 'the PDF layout step is reachable with the default document types');
    const sw = dialog.locator('[data-doc-include-infographic]');
    assert.equal(await sw.count(), 1, 'one Include infographic page switch');
    assert.equal(await sw.isChecked(), true, 'on by default');
    assert.match(await dialog.innerText(), /infographic page/i);
    await sw.setChecked(false, { force: true });
    assert.equal(await sw.isChecked(), false, 'the person can turn it off');
    await sw.setChecked(true, { force: true });
    assert.equal(await sw.isChecked(), true, 'and on again');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
