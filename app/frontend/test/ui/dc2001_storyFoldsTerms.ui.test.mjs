import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { calcNowFrom, goTo, mountWizard, next, openCard, openWizard } from './valueWizardSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const TITLES = ['Ramp and cost', 'Share caused by this use case', 'Confidence', 'Market data'];
const yearly = (amount) => ({ verb: 'INCREASE REVENUE', period: 'Per Year', estimated: true, entries: [{ kind: 'money', unit: 'USD', amount }], basis: { sampled_records: 1200, eligible_records: 48000, days: 90 } });
const ANSWERS = { currency: 'USD', attribution_pct: 100, drivers: { time_saved: { events_per_year: 1200, people: 2, hours_before: 3, hours_after: 1, cost_per_hour: 150 } } };
const SAVED = { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', yearly: yearly(777000), answers: ANSWERS };
const HISTORY = [
  { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', note: '', answers: ANSWERS, yearly: yearly(777000) },
  { version: 1, saved_at: '2026-11-19T10:00:00Z', saved_by: 'sam@example.com', note: '', answers: ANSWERS, yearly: yearly(300000) },
];

const pagesNow = (dialog) => dialog.locator('[data-wizard-page]').evaluateAll((n) => n.map((x) => x.getAttribute('data-wizard-page')));

test('D-c20-01: on the Value story the four sections are folds that start collapsed with their own titles and render no body until opened', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'story:draft');
    const folds = dialog.locator('[data-story-fold="ramp-cost"], [data-story-fold="credit"], [data-story-fold="confidence"], [data-story-fold="market-data"]');
    assert.equal(await folds.count(), 4);
    assert.deepEqual(await folds.evaluateAll((all) => all.map((d) => d.querySelector('summary').textContent.trim())), TITLES);
    assert.deepEqual(await folds.evaluateAll((all) => all.map((d) => d.open)), [false, false, false, false]);
    assert.equal(await dialog.locator('[data-story-fold] [data-wizard-page]').count(), 0, 'no section body is rendered while collapsed');
    await dialog.locator('[data-story-fold="ramp-cost"] summary').click();
    await dialog.locator('[data-wizard-page="economics:ramp"]').waitFor();
    assert.equal(await dialog.locator('[data-story-fold="ramp-cost"]').evaluate((d) => d.open), true);
  } finally { await ui.close(); }
});

test('D-c20-01: there is no separate Save page: the pages end story then terms, terms has no Next, and Accept and save is on terms', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    const seen = [];
    for (let i = 0; i < 24; i += 1) {
      await dialog.locator('[data-wizard-page]').first().waitFor({ timeout: 15000 });
      const here = await pagesNow(dialog);
      seen.push(...here);
      if (here.includes('terms')) break;
      await next(dialog);
      await page.waitForFunction((p) => document.querySelector('[role=dialog] [data-wizard-page]')?.getAttribute('data-wizard-page') !== p, here[0], { timeout: 15000 }).catch(() => {});
    }
    assert.ok(seen.includes('story:draft'));
    assert.equal(seen.at(-1), 'terms');
    assert.equal(seen.includes('save'), false, 'no page named save comes before the terms');
    assert.equal(seen.indexOf('story:draft') < seen.indexOf('terms'), true);
    assert.equal(await dialog.getByRole('button', { name: 'Next', exact: true }).count(), 0, 'terms is the last page');
    assert.equal(await dialog.getByRole('button', { name: 'Accept and save' }).count(), 1, 'Accept and save is on the terms page');
  } finally { await ui.close(); }
});

test('D-c20-01: the Terms page shows the total and, once saved, the undo history on the same page', async () => {
  const posts = [];
  const sessions = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, mayEdit: true } : s));
  const ui = await openUi('results', { ...REVIEW_STATE, sessions, results: REVIEW_RESULTS }, '', { mount: mountWizard({ posts, saved: SAVED, history: HISTORY }) });
  try {
    const { page } = ui;
    const card = page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').filter({ hasText: 'Predict churn' });
    await card.waitFor();
    await card.getByRole('button', { name: 'Edit value' }).click();
    await page.getByRole('button', { name: 'Recalculate' }).click();
    const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
    await dialog.waitFor();
    await goTo(dialog, 'terms');
    await dialog.locator('[data-save-total]').filter({ hasText: /\$/ }).waitFor({ timeout: 15000 });
    assert.equal(await dialog.locator('[data-wizard-page="terms"] [data-history-row]').count(), 0, 'history is not on the terms page before a save');
    await calcNowFrom(dialog);
    const same = dialog.locator('[data-wizard-page="save"]');
    assert.equal(await same.locator('[data-save-total]').count(), 1, 'total shown on the saved terms page');
    assert.equal(await same.locator('[data-value-accept]').count(), 1, 'the accept tick is on the same page');
    await same.getByText('History and notes', { exact: true }).click();
    await same.locator('[data-history-row]').first().waitFor({ timeout: 15000 });
    assert.equal(await same.getByRole('button', { name: 'Undo' }).isEnabled(), true);
  } finally { await ui.close(); }
});
