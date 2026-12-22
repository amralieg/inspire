// REQ-610 B: the run header's Avg go/inspire score is the run's one average (runAverageScore): the figure the server sends for the whole run wins over the use cases in hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE, REVIEW_SESSIONS } from './reviewFixtures.js';
import { SCORED, mountReview } from './req512Support.mjs';

test.after(closeBrowser);

test('REQ-610 B: the header counts row shows the average the server sent for the run', async () => {
  const sessions = REVIEW_SESSIONS.map((s) => (s.session_id === '42' ? { ...s, usecase_overview: { total: 3, high: 1, meets: 2, below: 1, domains: 1, unread: {}, preview_use_cases: [], avg_inspire_score: 3.25 } } : s));
  const ui = await openUi('results', { ...REVIEW_STATE, sessions, results: SCORED }, '', { mount: mountReview });
  try {
    await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
    const stat = ui.page.locator('[data-run-stat]', { hasText: 'Avg go/inspire score' }).first();
    await stat.waitFor({ timeout: 10000 });
    assert.match(await stat.innerText(), /3\.3|3\.2/, 'the server average, not the mean of the use cases in hand');
  } finally { await ui.close(); }
});
