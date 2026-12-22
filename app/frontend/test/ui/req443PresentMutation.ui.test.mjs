import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';


test.after(closeBrowser);

async function openHeld(size, take = Infinity) {
  const inflight = { now: 0, peak: 0, asked: [] };
  let release = () => {};
  const gate = new Promise((r) => { release = r; });
  const useCases = SCORED.domains.flatMap((d) => d.use_cases).slice(0, take).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: take === Infinity ? SCORED : { ...SCORED, domains: [{ ...SCORED.domains[0], use_cases: SCORED.domains[0].use_cases.slice(0, take) }] } }, '', { mount: (app) => {
    mountReview(app);
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.post('/api/inspire/value/case-plan', async (req, res) => {
      inflight.asked.push(req.body.use_case_id); inflight.now += 1; inflight.peak = Math.max(inflight.peak, inflight.now);
      await gate; inflight.now -= 1; res.json({});
    });
  } });
  await ui.page.setViewportSize(size);
  return { ui, inflight, release };
}

async function barIsAtTopOfList(ui) {
  const progress = ui.page.locator('[data-value-run-progress]');
  await progress.waitFor({ timeout: 3000 });
  const meter = progress.getByRole('progressbar', { name: 'Value progress' });
  assert.equal(await meter.getAttribute('aria-valuemax'), '6');
  const list = await ui.page.getByRole('region', { name: 'Use case list' }).boundingBox();
  const bar = await progress.boundingBox();
  assert.ok(bar && bar.y < list.y + 4, 'the bar is at the top of the use case list');
  await progress.locator('[data-value-bg]').getByRole('button', { name: 'Open' }).waitFor({ timeout: 3000 });
}

test('REQ-443 must-keep: the real run shows its progress bar above the list with an Open button', async () => {
  const { ui, release } = await openHeld({ width: 1440, height: 900 });
  try { await barIsAtTopOfList(ui); } finally { release(); await ui.close(); }
});

test('REQ-443 must-fail: the real page with the Open button planted away is caught by the same check', async () => {
  const { ui, release } = await openHeld({ width: 1440, height: 900 });
  try {
    await ui.page.locator('[data-value-run-progress]').waitFor({ timeout: 15000 });
    await ui.page.locator('[data-value-run-progress] [data-value-bg] button', { hasText: 'Open' }).evaluate((el) => el.remove());
    await assert.rejects(() => barIsAtTopOfList(ui));
  } finally { release(); await ui.close(); }
});
