// REQ-1552: during a first value-all run, at every progress tick the count next to the progress bar equals the count in the top summary box.
// The server totals the top box reads stay behind the run (they refetch); the box must still say what the bar says.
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

test('REQ-1552: the count next to the value progress bar equals the top box count at every tick of a first value-all run', async () => {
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
    const top = page.locator('[data-run-stat]').filter({ hasText: 'Value calculated' });
    const readNumbers = async () => {
      const bar = /(\d+) of (\d+) calculated/.exec(await label.innerText());
      const box = /(\d+) of (\d+)/.exec(await top.innerText());
      return { bar: bar && [Number(bar[1]), Number(bar[2])], box: box && [Number(box[1]), Number(box[2])] };
    };
    const seen = [];
    for (let tick = 1; tick <= 4; tick += 1) {
      for (let i = 0; i < 60 && waiting.length === 0; i += 1) await page.waitForTimeout(100);
      assert.ok(waiting.length > 0, `tick ${tick}: a value worker is waiting`);
      waiting.shift()();
      await page.waitForFunction((n) => /(\d+) of \d+ calculated/.exec(document.querySelector('[data-value-run-label]')?.textContent || '')?.[1] >= n, tick, { timeout: 15000 });
      await page.waitForTimeout(400);
      const got = await readNumbers();
      seen.push(got);
      assert.ok(got.bar && got.box, `tick ${tick}: both numbers are on screen: ${JSON.stringify(got)}`);
      assert.equal(got.box[0], got.bar[0], `tick ${tick}: the top box says ${got.box[0]} calculated, the bar says ${got.bar[0]}`);
    }
    assert.ok(seen.every((s, i) => i === 0 || s.bar[0] > seen[i - 1].bar[0]), `the bar moved at every tick: ${JSON.stringify(seen)}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally { waiting.splice(0).forEach((f) => f()); await ui.close(); }
});
