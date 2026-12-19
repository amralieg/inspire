// REQ-C65-005 (walkf608b R02 Monitor and Review FAIL): at 1440x900 and 1280x800 the Monitor and Review pages hold the ui-flow probe at
// 0 smallTargets, 0 plainChoices and 0 hiddenUnderFooter. Fail-pre (origin/dev): the Monitor "Add sample rows on the Generate data page" link is 16 px tall,
// the Review type chips carry no icon and are under 56 px, and the Review Strategy panel text sits under the sticky rail edge at 1280x800.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi, toView, idle } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { REVIEW_RESULTS } from './reviewFixtures.js';

test.after(closeBrowser);
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
const VIEWPORTS = [[1440, 900], [1280, 800]];

const EMPTY = ['airline.passenger.bookings', 'airline.passenger.flights'];
const uc = (no, name, type) => ({ No: no, Name: name, Statement: `${name} for the business`, Solution: `Build ${name}`, 'Business Value': 'pays back',
  'Tables Involved': 'main.s.orders', Priority: 'High', Quality: 'Medium', inspire_score: '5', Feasibility: '5', type });
const TYPED = { discovery_type: 'Deep', title: 'Acme Use Cases Catalog', delivery_order: [], domains: [{ domain_name: 'Customer', use_cases: [
  uc('N01-U01', 'Alpha one', 'Improvement'), uc('N01-U02', 'Beta two', 'Problem'), uc('N01-U03', 'Gamma three', 'Risk'), uc('N01-U04', 'Delta four', 'Opportunity') ] }] };

test('Monitor: the empty-tables link to Generate data is a 24 px target', async () => {
  const results = { run_status: 'warning', quality_bar: { mode: 'High', found: 6, meets: 0, below: 6, empty_tables: EMPTY, message: 'm' }, domains: [], delivery_order: [] };
  for (const [width, height] of VIEWPORTS) {
    const ui = await openUi('monitor', { results, useCases: [] }, '&run=none', { mount: (app) => {
      app.get('/api/inspire/session', (_q, res) => res.json({ session: { session_id: '42', business_name: 'airlines', create_at: new Date(Date.now() - 5400000).toISOString(),
        processing_status: 'done', completed_percent: 100, completed_on: new Date().toISOString(), last_updated: new Date().toISOString(), results_json: results } }));
      app.get('/api/inspire/steps', (_q, res) => res.json({ steps: [] }));
      app.post('/api/inspire/ack', (_q, res) => res.json({ success: true }));
    } });
    try {
      await ui.page.setViewportSize({ width, height });
      const link = ui.page.getByRole('button', { name: 'Add sample rows on the Generate data page' });
      await link.waitFor({ timeout: 10000 });
      const p = await probe(ui.page);
      assert.deepEqual(p.smallTargets, [], `${width}x${height} smallTargets`);
    } finally { await ui.close(); }
  }
});

test('Review: the type chips are icon cards, and no Strategy text sits under the footer, at both viewports', async () => {
  for (const [width, height] of VIEWPORTS) {
    const ui = await openUi('results', { ...REVIEW_STATE, results: TYPED });
    try {
      await ui.page.setViewportSize({ width, height });
      await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
      await idle(ui.page);
      await toView(ui.page, 'Use cases');
      const p = await probe(ui.page);
      assert.deepEqual(p.plainChoices, [], `${width}x${height} plainChoices`);
      assert.deepEqual(p.hiddenUnderFooter, [], `${width}x${height} hiddenUnderFooter`);
      assert.deepEqual(p.smallTargets, [], `${width}x${height} smallTargets`);
    } finally { await ui.close(); }
  }
});

test('Review (every use case tied to a strategy goal): the sticky side rail is not a footer for the use-case rows, at both viewports', async () => {
  const results = { ...REVIEW_RESULTS, strategy_coverage: { ...REVIEW_RESULTS.strategy_coverage, not_aligned: 0, gaps: [] } };
  for (const [width, height] of VIEWPORTS) {
    const ui = await openUi('results', { ...REVIEW_STATE, results });
    try {
      await ui.page.setViewportSize({ width, height });
      await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
      await idle(ui.page);
      await toView(ui.page, 'Use cases');
      const p = await probe(ui.page);
      assert.deepEqual([p.plainChoices, p.hiddenUnderFooter, p.smallTargets], [[], [], []], `${width}x${height}`);
    } finally { await ui.close(); }
  }
});

// REQ-1223: the Edit/Rename button was 23.99994 px tall under load (14 px line + 2 x 5 px padding, sub-pixel rounding), so the 24 px probe flaked.
// A min height makes the 24 px target exact; every use of EDIT_BTN shares it.
test('Review: the Edit/Rename button has a 24 px minimum height so the target never rounds under 24', async () => {
  const src = fs.readFileSync(new URL('../../src/components/UseCaseNameEditor.jsx', import.meta.url), 'utf8');
  const btn = src.match(/export const EDIT_BTN = '([^']+)'/)[1].split(' ');
  assert.ok(btn.includes('min-h-6'), 'EDIT_BTN carries min-h-6');
});
