// REQ-765: the Results page of a Match run shows the exact use cases the user passed, each with the "Inspire Match Score" box (0-10);
// a Discover run in the same page keeps "go/inspire" with no Match wording. Fails if a row drops the inspire_match_score from its use case.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
const SCORES = [7, 0, 10, 3, 5, 9];
const mapUcs = (fn) => { let i = 0; return { ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => fn(u, i++)) })) }; };
const withMatch = () => mapUcs((u, i) => ({ ...u, inspire_match_score: SCORES[i] }));
const withDiscover = () => mapUcs((u, i) => ({ ...u, inspire_score: 5 + i / 2 }));

async function rows(results) {
  const ui = await openUi('results', { ...REVIEW_STATE, results }, '', { mount });
  const list = ui.page.getByRole('region', { name: 'Use case list' });
  await list.locator('[data-use-case-row]').first().waitFor({ timeout: 20000 });
  return { ui, list: list.locator('[data-use-case-row]') };
}

test('REQ-765: every Match result row shows Inspire Match Score 0-10 and only the passed use cases are listed', async () => {
  const { ui, list } = await rows(withMatch());
  try {
    assert.equal(await list.count(), SCORES.length, 'exactly the passed use cases');
    const boxes = list.locator('[data-score-box]');
    assert.equal(await boxes.count(), SCORES.length, 'one score box per row');
    const texts = await boxes.allInnerTexts();
    // The page orders rows by its own sort, so compare the shown scores as a set.
    const shown = texts.map((t) => {
      assert.match(t, /Inspire Match Score/i, 'row says Match Score');
      assert.match(t, /out of 10/i);
      return Number(t.replace(/out of 10/i, '').match(/\b\d+\b/)[0]);
    });
    assert.deepEqual(shown.sort((a, b) => a - b), [...SCORES].sort((a, b) => a - b));
  } finally { await ui.close(); }
});

test('REQ-765: a Discover run on the same page keeps go/inspire and shows no Match wording', async () => {
  const { ui, list } = await rows(withDiscover());
  try {
    const texts = await list.locator('[data-score-box]').allInnerTexts();
    assert.ok(texts.length > 0);
    texts.forEach((t) => { assert.match(t, /go\/inspire/i); assert.doesNotMatch(t, /Match/i); });
  } finally { await ui.close(); }
});

test('REQ-765: a use case whose inspire_match_score is null shows go/inspire, never a Match Score box', async () => {
  const { ui, list } = await rows(mapUcs((u, i) => ({ ...u, inspire_match_score: null, inspire_score: 5 + i / 2 })));
  try {
    const texts = await list.locator('[data-score-box]').allInnerTexts();
    assert.ok(texts.length > 0);
    texts.forEach((t) => { assert.match(t, /go\/inspire/i); assert.doesNotMatch(t, /Match/i); });
  } finally { await ui.close(); }
});
