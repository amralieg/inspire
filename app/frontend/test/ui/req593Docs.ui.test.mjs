// REQ-593 D8, D10, D11 on the real Generate documents dialog, opened for ONE use case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);
const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));

async function openOne(saves) {
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_q, res) => res.json({ answers: {} }));
    app.post('/api/inspire/docs/save', (req, res) => { saves.push(req.body); res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 }); });
    app.post('/api/inspire/docs/translate', (req, res) => res.json({ language: req.body.language, texts: req.body.texts }));
    app.get('/api/workspace/list', (_q, res) => res.json({ files: [] }));
  };
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount });
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
  await ui.page.getByRole('checkbox', { name: 'Select Predict churn', exact: true }).check();
  await ui.page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
  const dialog = ui.page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor();
  return { ui, dialog };
}
const pageOf = (dialog) => dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
const only = async (dialog, kind) => {
  for (const k of await dialog.locator('[data-doc-kind]').evaluateAll((els) => els.map((e) => e.getAttribute('data-doc-kind')))) {
    const box = dialog.locator(`[data-doc-kind="${k}"]`);
    if ((await box.getAttribute('aria-checked') === 'true') !== (k === kind)) await box.click();
  }
};
const next = (dialog) => dialog.getByRole('button', { name: /^Next/ }).click();

test('D8: from one use case the wizard has no "Documents for" row and no "How many files" step', async () => {
  const { ui, dialog } = await openOne([]);
  try {
    assert.equal(await dialog.getByRole('radiogroup', { name: 'Documents for' }).count(), 0);
    assert.equal(await dialog.locator('[data-doc-scope]').count(), 0);
    for (let i = 0; i < 9 && (await pageOf(dialog)) !== 'review'; i += 1) {
      assert.equal(await dialog.getByText('How many files').count(), 0, `no "How many files" on ${await pageOf(dialog)}`);
      await next(dialog);
    }
    assert.equal(await pageOf(dialog), 'review');
  } finally { await ui.close(); }
});

test('D10: the PowerPoint layout step marks Infographic Recommended and has it picked', async () => {
  const { ui, dialog } = await openOne([]);
  try {
    await only(dialog, 'pptx');
    for (let i = 0; i < 9 && (await pageOf(dialog)) !== 'lay_pptx'; i += 1) await next(dialog);
    assert.equal(await pageOf(dialog), 'lay_pptx');
    const info = dialog.locator('[data-doc-layout="infographic"]');
    assert.equal(await info.getAttribute('aria-checked'), 'true');
    assert.equal(await info.locator('[data-recommended]').count(), 1, 'Recommended badge on the infographic');
    assert.equal(await dialog.locator('[data-doc-layout]:not([data-doc-layout="infographic"]) [data-recommended]').count(), 0, 'on no other choice');
  } finally { await ui.close(); }
});

test('D11: the saved PowerPoint is named by its use case, with no run or business name', async () => {
  const saves = [];
  const { ui, dialog } = await openOne(saves);
  try {
    await only(dialog, 'pptx');
    for (let i = 0; i < 9 && (await pageOf(dialog)) !== 'review'; i += 1) await next(dialog);
    await dialog.getByRole('button', { name: /^✦?\s*Generate \d+ files?$/ }).click();
    const end = Date.now() + 90000;
    const files = () => saves.filter((x) => !/_strategy\.pdf$/.test(x.name));
    while (!files().length && Date.now() < end) await new Promise((r) => setTimeout(r, 100));
    assert.equal(files().length, 1);
    assert.match(files()[0].name, /^[A-Za-z0-9-]+ Predict churn_en\.pptx$/);
    assert.ok(!/Acme|run/i.test(files()[0].name.replace('Predict churn', '')), files()[0].name);
  } finally { await ui.close(); }
});
