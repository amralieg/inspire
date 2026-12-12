// REQ-441a: a bulk value run starts four workers at once. REQ-443: the run shows a progress bar at the top of the use case list with Open and Stop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

async function openHeld(size) {
  const inflight = { now: 0, peak: 0, asked: [] };
  let release = () => {};
  const gate = new Promise((r) => { release = r; });
  const useCases = SCORED.domains.flatMap((d) => d.use_cases).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: SCORED }, '', { mount: (app) => {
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

for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`REQ-441a/443: four value workers start at once and the progress bar sits above the list at ${size.width}x${size.height}`, async () => {
    const { ui, inflight, release } = await openHeld(size);
    const { page } = ui;
    try {
      const progress = page.locator('[data-value-run-progress]');
      await progress.waitFor({ timeout: 15000 });
      for (let i = 0; i < 50 && inflight.now < 4; i += 1) await page.waitForTimeout(100);
      await page.waitForTimeout(500);
      assert.equal(inflight.peak, 4, `exactly four workers are asked at the start (peak ${inflight.peak}, asked ${inflight.asked.length})`);
      const meter = progress.locator('progress[aria-label="Value progress"]');
      assert.equal(await meter.count(), 1, 'a progress bar shows');
      assert.equal(await meter.evaluate((el) => el.max), 6, 'the bar counts the six ticked use cases');
      assert.match(await progress.locator('[data-value-run-label]').innerText(), /\d+ of 6/, 'the label says how far the run is');
      assert.ok(await progress.locator('[data-value-run-total]').isVisible(), 'the value so far box is on the left of the bar');
      const list = await page.getByRole('region', { name: 'Use case list' }).boundingBox();
      const bar = await progress.boundingBox();
      assert.ok(bar && bar.y < list.y + 4, `the bar is at the top of the use case list (bar y=${bar?.y}, list y=${list.y})`);
      assert.ok(bar.x >= 0 && bar.x + bar.width <= size.width, 'the bar fits the window');
    } finally { release(); await ui.close(); }
  });
}
