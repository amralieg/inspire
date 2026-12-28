// REQ-770: while the value run goes, the box on the left of the progress bar at the top of the use cases adds each finished value as it is calculated.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { PLAN } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const NONE = { status: 'none', amount: null, currency: null };
const NO_VALUES = { run: { totals: [], n: 6, n_calculated: 0, n_estimated: 0, n_none: 6, by_verb: [] },
  use_cases: Object.fromEntries(['N01-U01', 'N01-U02', 'N01-U03', 'N01-U04', 'N02-U01', 'N02-U02'].map((id) => [id, NONE])) };

test('REQ-770: the Value so far box sits left of the progress bar at the top and its total grows with every finished use case', async () => {
  const waiting = [];
  const asked = [];
  const useCases = SCORED.domains.flatMap((d) => d.use_cases).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: SCORED }, '', { mount: (app) => {
    app.get('/api/inspire/value/totals', (_req, res) => res.json(NO_VALUES));
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    mountReview(app);
    app.post('/api/inspire/value/case-plan', (req, res) => { asked.push(req.body.use_case_id); waiting.push(() => res.json({ plan: { ...PLAN, use_case_id: req.body.use_case_id, basis: 'use_case' } })); });
  } });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const label = page.locator('[data-value-run-progress] [data-value-run-label]');
    await label.waitFor({ timeout: 15000 });
    const amount = page.locator('[data-value-run-total] [data-total-amount]');
    const UNIT = { K: 1e3, M: 1e6, B: 1e9 };
    const read = async () => { const m = /([\d.]+)\s*([KMB]?)/.exec(await amount.innerText()); return m ? Number(m[1]) * (UNIT[m[2]] || 1) : 0; };
    const boxAt = await page.locator('[data-value-run-total]').boundingBox();
    const barAt = await page.locator('[data-value-run-progress] [data-value-bg]').boundingBox();
    const listAt = await page.getByRole('region', { name: 'Use case list' }).boundingBox();
    assert.ok(boxAt.x + boxAt.width <= barAt.x + 1, `the box (right ${boxAt.x + boxAt.width}) is on the left of the bar (left ${barAt.x})`);
    assert.ok(boxAt.y < listAt.y + 4, 'the box is at the top of the use case list');
    assert.equal(await read(), 0, 'nothing calculated, nothing added');
    const seen = [];
    for (let tick = 1; tick <= 3; tick += 1) {
      for (let i = 0; i < 60 && waiting.length === 0; i += 1) await page.waitForTimeout(100);
      assert.ok(waiting.length > 0, `tick ${tick}: a value worker is waiting`);
      waiting.shift()();
      await page.waitForFunction((n) => /(\d+) of \d+ calculated/.exec(document.querySelector('[data-value-run-label]')?.textContent || '')?.[1] >= n, tick, { timeout: 15000 });
      await page.waitForTimeout(400);
      seen.push(await read());
    }
    assert.ok(seen[0] > 0, `the first finished use case is added: ${seen}`);
    assert.ok(seen.every((v, i) => i === 0 || v > seen[i - 1]), `the box total grew at every tick: ${seen}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally { waiting.splice(0).forEach((f) => f()); await ui.close(); }
});
