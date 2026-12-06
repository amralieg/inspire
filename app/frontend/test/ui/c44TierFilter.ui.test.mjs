// C44 (REQ-814, REQ-815): the Review list filters by tier (Invest, Plan, Explore, Investigate) instead of Ultra High .. Low, and every use case shows its tier badge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, toView } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const uc = (no, name, score, feas, extra = {}) => ({
  No: no, Name: name, Statement: `${name} for the business`, Solution: `Build ${name.toLowerCase()}`, 'Business Value': `${name} pays back`,
  'Tables Involved': 'main.s.orders', Priority: 'Ultra High', Quality: 'Medium', inspire_score: String(score), Feasibility: String(feas), ...extra,
});
const RESULTS = {
  discovery_type: 'Deep', title: 'Acme Use Cases Catalog',
  domains: [{ domain_name: 'Customer', use_cases: [
    uc('N01-U01', 'Zeta churn', 9, 9), uc('N01-U02', 'Alpha basket', 5, 5), uc('N01-U03', 'Middle stock', 7, 6.5), uc('N01-U04', 'Twin one', 3, 3), uc('N01-U05', 'Twin two', 6, 5.5),
  ] }],
  delivery_order: [],
};
const TIERS = ['Invest', 'Plan', 'Explore', 'Investigate'];
const rows = (page) => page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');
const badges = (page) => rows(page).evaluateAll((els) => els.map((el) => el.querySelector('[data-tier-badge]')?.getAttribute('data-tier-badge') || null));

test('the Review list filters by the four tier names, and every row carries its tier badge', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await rows(page).first().waitFor();
    await idle(page);
    await toView(page, 'Use cases');
    const all = await badges(page);
    assert.equal(all.length, 5);
    assert.ok(all.every((b) => TIERS.includes(b)), `each row has a tier badge: ${all}`);
    assert.deepEqual(await page.locator('[data-tier-filter]').evaluateAll((els) => els.map((el) => el.getAttribute('data-tier-filter'))), TIERS, 'the four names, in this order');
    for (const name of ['Ultra High', 'Very High', 'High', 'Medium', 'Low']) assert.equal(await page.getByRole('button', { name: new RegExp(`^${name}\\s*\\d*$`) }).count(), 0, `no ${name} filter`);
    const present = TIERS.filter((t) => all.includes(t));
    assert.ok(present.length >= 2, 'the run spreads over several tiers');
    for (const t of present) {
      await page.locator(`[data-tier-filter="${t}"]`).click();
      const shown = await badges(page);
      assert.equal(shown.length, all.filter((b) => b === t).length, `${t} filter shows its rows`);
      assert.ok(shown.every((b) => b === t));
      await page.locator(`[data-tier-filter="${t}"]`).click();
    }
    assert.equal((await badges(page)).length, 5);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
