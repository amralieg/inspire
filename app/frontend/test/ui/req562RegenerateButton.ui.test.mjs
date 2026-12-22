import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: '/Workspace/Users/me@example.com/inspire_out', output_language: 'English' } : s));
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const FIRST = 'N01-U03';
const SECOND = 'N01-U04';

const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
  app.get('/api/workspace/list', (_req, res) => res.json({ files: [] }));
};
const init = async (page) => {
  await page.route(/\/api\/inspire\/usecases\?/, async (route) => {
    const response = await route.fetch();
    const body = await response.json().catch(() => ({}));
    const rows = (body.usecases || []).filter((r) => String(r.id) !== FIRST);
    rows.push({ ...((body.usecases || []).find((r) => String(r.id) === FIRST) || { id: FIRST, session_id: 42, use_case: FIRST, Name: FIRST }), docs_generated_at: '2026-11-27T10:00:00Z' });
    await route.fulfill({ response, json: { ...body, usecases: rows } });
  });
};

async function finalButton(page, id) {
  await page.locator(`[data-use-case-row][data-use-case-no="${id}"]`).locator('button').filter({ hasText: /strategy docs/i }).click();
  const dialog = page.getByRole('dialog', { name: /Strategy Docs/ });
  await dialog.waitFor();
  for (let i = 0; i < 9 && (await dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page')) !== 'review'; i += 1) await dialog.getByRole('button', { name: /^Next/ }).click();
  const text = (await dialog.getByRole('button', { name: /generate \d+ files?$/i }).innerText()).trim();
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' }).catch(() => {});
  return text;
}

test('REQ-562: the wizard button says Re-generate for a use case that has documents and Generate for one that has none', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS, results: REVIEW_RESULTS }, '', { mount, init });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
    await page.locator(`[data-use-case-row][data-use-case-no="${FIRST}"] [data-docs-made]`).waitFor({ timeout: 15000 });
    assert.match(await finalButton(page, FIRST), /^✦\s*Re-generate \d+ files?$/);
    assert.match(await finalButton(page, SECOND), /^✦\s*Generate \d+ files?$/);
  } finally {
    await ui.close();
  }
});
