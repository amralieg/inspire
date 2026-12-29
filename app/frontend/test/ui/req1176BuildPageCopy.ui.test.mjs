import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_WORDS, tooLong, jargonIn } from '../mvpPageCopy.test.mjs';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { built } from './implementFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mountBase = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
};

async function rendered(history) {
  const ui = await openUi('app', { ...REVIEW_STATE, history }, '', { mount: mountBase });
  const { page } = ui;
  try {
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => !document.body.innerText.includes('Connecting to workspace'), null, { timeout: 20000 });
    await page.evaluate(() => { window.location.hash = '#/build/42/N01-U01'; });
    await page.locator('[aria-label="Use case"]').waitFor({ timeout: 20000 });
    await page.waitForTimeout(800);
    return await page.locator('main p').evaluateAll((els) => els.filter((e) => e.getClientRects().length > 0).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
  } finally {
    await ui.close();
  }
}

test('REQ-1176: the rendered Build page has no paragraph over the word limit and no internal term, before and after a build', async () => {
  for (const [label, history] of [['nothing built', []], ['built', [built({ use_case_id: 'N01-U01' })]]]) {
    const texts = await rendered(history);
    assert.ok(texts.length > 0, `${label}: the page shows paragraphs`);
    assert.deepEqual(tooLong(texts), [], `${label}: a paragraph runs past ${MAX_WORDS} words`);
    assert.deepEqual(jargonIn(texts), [], `${label}: an internal term is on screen`);
  }
});

test('REQ-1176 planted: an over-long paragraph and a lane id line on the rendered page are caught by the same judge', () => {
  assert.equal(tooLong([`${'word '.repeat(MAX_WORDS + 5)}`.trim()]).length, 1);
  assert.equal(jargonIn(['Build failed in lane 3, see run id 42']).length, 1);
});
