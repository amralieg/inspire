// REQ-526: the real style picker of the generate-docs wizard offers the styles, original is the default, and the picked style is the one the infographic is drawn in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: '/Workspace/Users/me@example.com/inspire_out', output_language: 'English' } : s));
const PICKED = ['Predict churn', 'Score upsell'];
const NEW_IDS = ['original', 'editorial_ink', 'bold', 'consulting'];
const OLD_IDS = ['midnight', 'executive', 'vivid', 'editorial', 'neon', 'organic', 'gold', 'blueprint'];
const dialogOf = (page) => page.getByRole('dialog', { name: /Strategy Docs/ });
const currentPage = (dialog) => dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
async function openStyle() {
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount: (app) => { app.get('/api/inspire/value/answers', (_q, r) => r.json({ answers: {} }));
    // REQ-121 (strategyDoc.js:41): Results saves the run's strategy PDF itself; without this route the harness answered 403.
    app.post('/api/inspire/docs/save', (req, res) => res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 }));
    app.get('/api/workspace/list', (_q, r) => r.json({ files: [] })); } });
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
  for (const n of PICKED) await ui.page.getByRole('checkbox', { name: `Select ${n}`, exact: true }).check();
  await ui.page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Strategy Docs/ }).click();
  const dialog = dialogOf(ui.page);
  await dialog.waitFor();
  await dialog.locator('[data-doc-scope="each"]').click();
  for (let i = 0; i < 6 && (await currentPage(dialog)) !== 'style'; i += 1) await dialog.getByRole('button', { name: /^Next/ }).click();
  return { ui, dialog };
}

const pageFill = (html) => html.match(/<rect width="\d+" height="\d+" fill="(#[0-9A-Fa-f]{6})"/)?.[1].toUpperCase();

test('P1: the picker offers 12 styles with original checked; picking each design draws the preview infographic in that design', async () => {
  const { ui, dialog } = await openStyle();
  try {
    const ids = await dialog.locator('[data-doc-style]').evaluateAll((els) => els.map((e) => e.getAttribute('data-doc-style')));
    assert.deepEqual(ids, [...NEW_IDS, ...OLD_IDS]);
    assert.equal(await dialog.locator('[data-doc-style="original"]').getAttribute('aria-checked'), 'true');
    const fills = {};
    for (const id of NEW_IDS) {
      await dialog.locator(`[data-doc-style="${id}"]`).click();
      assert.equal(await dialog.locator(`[data-doc-style="${id}"]`).getAttribute('aria-checked'), 'true');
      const h = await dialog.locator('[data-docs-preview] svg').first().evaluate((el) => el.outerHTML); fills[id] = pageFill(h) || h.slice(0, 300);
    }
    assert.equal(new Set(Object.values(fills)).size, 4, JSON.stringify(fills));
  } finally { await ui.close(); }
});
