import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { PENDING_SOME, PENDING_TEXT } from './c36Fixtures.mjs';

test.after(closeBrowser);

const made = (r) => ({
  ...r,
  domains: r.domains.map((d) => ({
    ...d,
    use_cases: d.use_cases.map((u) => (u.No === 'N01-U01' ? { ...u, notebook_path: '/Workspace/x/churn', genie_instruction: 'Answer churn questions' } : u)),
  })),
});
const list = (page) => page.getByRole('region', { name: 'Use case list' });
const kindsOn = (locator) => locator.locator('[data-pending-artifact]').evaluateAll((els) => els.map((el) => el.getAttribute('data-pending-artifact')).sort());

test('REQ-581 U4: a pending kind Implement has produced stops showing pending on that use case, the others keep it', async () => {
  const results = made(REVIEW_RESULTS);
  const mount = (app) => app.get('/api/inspire/results', (_req, res) => res.json({ results, found: true, pending_artifacts: PENDING_SOME }));
  const ui = await openUi('results', { ...REVIEW_STATE, results }, '', { mount });
  const { page } = ui;
  try {
    await list(page).locator('[data-use-case-row]').first().waitFor({ timeout: 20000 });
    const churn = list(page).locator('[data-use-case-row]').filter({ hasText: 'Predict churn' }).first();
    const upsell = list(page).locator('[data-use-case-row]').filter({ hasText: 'Score upsell' }).first();
    await upsell.locator('[data-pending-artifact]').first().waitFor({ timeout: 15000 });
    assert.deepEqual(await kindsOn(churn), ['docs'], 'notebook and Genie instructions are made, only the session-wide docs stay pending');
    for (const text of await churn.locator('[data-pending-artifact]').allInnerTexts()) assert.match(text, PENDING_TEXT);
    assert.deepEqual(await kindsOn(upsell), ['docs']);
  } finally { await ui.close(); }
});
