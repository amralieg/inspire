// REQ-608: the Review type filter is visible chips (5 or fewer choices), never a hidden select; picking a type narrows the list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, toView } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const TYPES = ['Improvement', 'Problem', 'Risk', 'Opportunity'];
const uc = (no, name, type) => ({
  No: no, Name: name, Statement: `${name} for the business`, Solution: `Build ${name.toLowerCase()}`, 'Business Value': `${name} pays back`,
  'Tables Involved': 'main.s.orders', Priority: 'High', Quality: 'Medium', inspire_score: '5', Feasibility: '5', type,
});
const RESULTS = {
  discovery_type: 'Deep', title: 'Acme Use Cases Catalog',
  domains: [{ domain_name: 'Customer', use_cases: [
    uc('N01-U01', 'Alpha one', 'Improvement'), uc('N01-U02', 'Beta two', 'Problem'), uc('N01-U03', 'Gamma three', 'Risk'),
    uc('N01-U04', 'Delta four', 'Opportunity'), uc('N01-U05', 'Epsilon five', 'Risk'),
  ] }],
  delivery_order: [],
};
const rows = (page) => page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');

test('REQ-608: the type filter is chips with no small select, and each type narrows the list', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    await rows(page).first().waitFor();
    await idle(page);
    await toView(page, 'Use cases');
    const small = await page.locator('select').evaluateAll((els) => els.filter((s) => s.options.length <= 5).map((s) => s.getAttribute('aria-label')));
    assert.deepEqual(small, [], 'no select with 5 or fewer options');
    assert.deepEqual(await page.locator('[data-type-filter]').evaluateAll((els) => els.map((e) => e.getAttribute('data-type-filter'))), ['all', ...TYPES.filter((t) => RESULTS.domains[0].use_cases.some((u) => u.type === t))]);
    assert.equal(await rows(page).count(), 5);
    await page.locator('[data-type-filter="Risk"]').click();
    assert.equal(await rows(page).count(), 2, 'Risk narrows the list');
    await page.locator('[data-type-filter="Problem"]').click();
    assert.equal(await rows(page).count(), 1);
    await page.locator('[data-type-filter="all"]').click();
    assert.equal(await rows(page).count(), 5);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});

// REQ-608 (fix608ui): the live walk's probe on Review passes at both viewports: the type chips are plain visible options (icon, 56 px).
import fs from 'node:fs';
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
for (const [w, h] of [[1440, 900], [1280, 800]]) {
  test(`REQ-608: Review at ${w}x${h} has no plainChoices (type chips are icon cards)`, async () => {
    const ui = await openUi('results', { ...REVIEW_STATE, results: RESULTS });
    const { page } = ui;
    try {
      await page.setViewportSize({ width: w, height: h });
      await rows(page).first().waitFor();
      await idle(page);
      await toView(page, 'Use cases');
      const p = JSON.parse(await page.evaluate(PROBE));
      assert.deepEqual(p.plainChoices, [], 'type filter chips are icon cards of 56 px');
    } finally { await ui.close(); }
  });
}
