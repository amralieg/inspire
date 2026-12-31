// C47-CUJ-B-BUG-16 (REQ-544, SEC-12): the value history's Undo is owners-only on the server, so a person whose session row says mayEdit false sees it disabled with the reason.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { calcNowFrom, goTo, mountWizard } from './valueWizardSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const yearly = (amount) => ({ verb: 'INCREASE REVENUE', period: 'Per Year', estimated: true, entries: [{ kind: 'money', unit: 'USD', amount }], basis: { sampled_records: 1200, eligible_records: 48000, days: 90 } });
const ANSWERS = { currency: 'USD', attribution_pct: 100, drivers: { time_saved: { events_per_year: 1200, people: 2, hours_before: 3, hours_after: 1, cost_per_hour: 150 } } };
const SAVED = { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', yearly: yearly(777000), answers: ANSWERS };
const HISTORY = [
  { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', note: '', answers: ANSWERS, yearly: yearly(777000) },
  { version: 1, saved_at: '2026-11-19T10:00:00Z', saved_by: 'sam@example.com', note: '', answers: ANSWERS, yearly: yearly(300000) },
];

async function undoButton(mayEdit) {
  const posts = [];
  const sessions = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, mayEdit } : s));
  const ui = await openUi('results', { ...REVIEW_STATE, sessions, results: REVIEW_RESULTS }, '', { mount: mountWizard({ posts, saved: SAVED, history: HISTORY }) });
  const { page } = ui;
  const card = page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').filter({ hasText: 'Predict churn' });
  await card.waitFor();
  await card.getByRole('button', { name: 'Edit value' }).click();
  await page.getByRole('button', { name: 'Recalculate' }).click();
  const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
  await dialog.waitFor();
  await goTo(dialog, 'terms');
  await calcNowFrom(dialog);
  await dialog.getByText('History and notes', { exact: true }).click();
  await dialog.locator('[data-history-row]').first().waitFor({ timeout: 15000 });
  return { ui, button: dialog.getByRole('button', { name: 'Undo' }) };
}

test('C47-CUJ-B-BUG-16: a reader (mayEdit false) sees Undo disabled with a plain reason', async () => {
  const { ui, button } = await undoButton(false);
  try {
    assert.equal(await button.isDisabled(), true);
    assert.match(await button.getAttribute('title'), /owner of the use case, or an App manager/);
  } finally { await ui.close(); }
});

test('the launcher (mayEdit true) still has an enabled Undo', async () => {
  const { ui, button } = await undoButton(true);
  try { assert.equal(await button.isDisabled(), false); } finally { await ui.close(); }
});
