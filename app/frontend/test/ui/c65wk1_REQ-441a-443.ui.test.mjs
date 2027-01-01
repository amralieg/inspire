// REQ-441a: a bulk value run starts four workers at once. REQ-443: the run shows a progress bar at the top of the use case list with Open and Stop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { mountReview, SCORED, TOTALS } from './req512Support.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

async function openHeld(size, take = Infinity, totals = null) {
  const inflight = { now: 0, peak: 0, asked: [] };
  let release = () => {};
  const gate = new Promise((r) => { release = r; });
  const useCases = SCORED.domains.flatMap((d) => d.use_cases).slice(0, take).map((u) => ({ id: u.No, use_case: u.Name, name_with_technique: u.Name, primary_table: u['Tables Involved'], tables_involved: u['Tables Involved'] }));
  const ui = await openUi('results', { ...REVIEW_STATE, useCases, results: take === Infinity ? SCORED : { ...SCORED, domains: [{ ...SCORED.domains[0], use_cases: SCORED.domains[0].use_cases.slice(0, take) }] } }, '', { mount: (app) => {
    if (totals) app.get('/api/inspire/value/totals', (_req, res) => res.json(totals));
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
      const meter = progress.getByRole('progressbar', { name: 'Value progress' });
      assert.equal(await meter.count(), 1, 'a progress bar shows');
      assert.equal(await meter.getAttribute('aria-valuemax'), '6', 'the bar counts the six ticked use cases');
      assert.match(await progress.locator('[data-value-run-label]').innerText(), /\d+ of 6/, 'the label says how far the run is');
      assert.ok(await progress.locator('[data-value-run-total]').isVisible(), 'the value so far box is on the left of the bar');
      const list = await page.getByRole('region', { name: 'Use case list' }).boundingBox();
      const bar = await progress.boundingBox();
      assert.ok(bar && bar.y < list.y + 4, `the bar is at the top of the use case list (bar y=${bar?.y}, list y=${list.y})`);
      assert.ok(bar.x >= 0 && bar.x + bar.width <= size.width, 'the bar fits the window');
    } finally { release(); await ui.close(); }
  });
}

test('REQ-443: Stop on the value bar ends the run: no use case is asked after it, the rest are stopped, Dismiss replaces Stop', async () => {
  const { ui, inflight, release } = await openHeld({ width: 1440, height: 900 });
  const { page } = ui;
  try {
    const bar = page.locator('[data-value-run-progress] [data-value-bg]');
    await bar.waitFor({ timeout: 15000 });
    for (let i = 0; i < 50 && inflight.now < 4; i += 1) await page.waitForTimeout(100);
    assert.equal(inflight.now, 4, 'four are in flight before Stop');
    await bar.getByRole('button', { name: 'Stop' }).click();
    release();
    await bar.getByRole('button', { name: 'Dismiss' }).waitFor({ timeout: 15000 });
    await page.waitForTimeout(500);
    assert.equal(inflight.asked.length, 4, `no use case is asked after Stop (asked ${inflight.asked.length})`);
    assert.equal(await bar.getByRole('button', { name: 'Stop' }).count(), 0, 'Stop is gone once the run has ended');
    await bar.getByRole('button', { name: 'Dismiss' }).click();
    assert.equal(await page.locator('[data-value-run-progress]').count(), 0, 'Dismiss clears the bar');
  } finally { release(); await ui.close(); }
});

test('REQ-443: Open on the value bar lands on the use case being calculated', async () => {
  const { ui, inflight, release } = await openHeld({ width: 1440, height: 900 });
  const { page } = ui;
  try {
    const bar = page.locator('[data-value-run-progress] [data-value-bg]');
    await bar.waitFor({ timeout: 15000 });
    for (let i = 0; i < 50 && inflight.now < 4; i += 1) await page.waitForTimeout(100);
    await bar.getByRole('button', { name: 'Open' }).click();
    const landed = page.locator('[data-value-run-opened]');
    await landed.waitFor({ timeout: 5000 });
    assert.ok(inflight.asked.includes(await landed.getAttribute('data-use-case-id')), 'Open lands on a use case that is being calculated');
    assert.ok(await landed.isVisible(), 'the card is on screen');
  } finally { release(); await ui.close(); }
});

test('REQ-443: Open on the value bar scrolls the list back to the use case being calculated, even after the list was scrolled away', async () => {
  const { ui, inflight, release } = await openHeld({ width: 1440, height: 420 });
  const { page } = ui;
  try {
    const bar = page.locator('[data-value-run-progress] [data-value-bg]');
    await bar.waitFor({ timeout: 15000 });
    for (let i = 0; i < 50 && inflight.now < 4; i += 1) await page.waitForTimeout(100);
    // Scroll the use case being calculated out of the window, as a person reading further down the list would.
    await page.evaluate(() => { for (const el of document.querySelectorAll('*')) if (el.scrollHeight > el.clientHeight + 50) el.scrollTop = el.scrollHeight; window.scrollTo(0, document.body.scrollHeight); });
    await page.waitForTimeout(300);
    const target = page.locator(`[data-use-case-id="${inflight.asked[0]}"]`).first();
    const offscreen = await target.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom < 0 || r.top > window.innerHeight; });
    assert.equal(offscreen, true, 'the setup moved the card out of the window');
    await bar.getByRole('button', { name: 'Open' }).click();
    await page.locator('[data-value-run-opened]').waitFor({ timeout: 5000 });
    await page.waitForTimeout(500);
    const landed = page.locator('[data-value-run-opened]').first();
    const inWindow = await landed.evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight; });
    assert.equal(inWindow, true, 'Open brings the card into the window');
  } finally { release(); await ui.close(); }
});

// REQ-1552: the first value run on a session (one use case with no saved value) shows "n of N" while it runs, as later runs do.
test('REQ-1552: a first run of one use case shows the "0 of 1 calculated" count while it runs', async () => {
  const { ui, release } = await openHeld({ width: 1440, height: 900 }, 1, { ...TOTALS, use_cases: { ...TOTALS.use_cases, 'N01-U01': { status: 'none', verb: null, amount: null, currency: null } } });
  const { page } = ui;
  try {
    const progress = page.locator('[data-value-run-progress]');
    await progress.waitFor({ timeout: 15000 });
    assert.match(await progress.locator('[data-value-run-label]').innerText(), /0 of 1 calculated/, 'the first run says how far it is');
  } finally { release(); await ui.close(); }
});

test('REQ-443: Open on the value bar reopens the live run dialog; Run in background hides it and the bar goes on; a run nobody started opens no dialog', async () => {
  const { ui, inflight, release } = await openHeld({ width: 1440, height: 900 });
  const { page } = ui;
  try {
    const bar = page.locator('[data-value-run-progress] [data-value-bg]');
    await bar.waitFor({ timeout: 15000 });
    for (let i = 0; i < 50 && inflight.now < 4; i += 1) await page.waitForTimeout(100);
    const dialog = page.getByRole('dialog', { name: 'Value run' });
    assert.equal(await dialog.count(), 0, 'a run that started on its own runs in the background, no dialog');
    await bar.getByRole('button', { name: 'Open' }).click();
    await dialog.waitFor({ timeout: 5000 });
    assert.equal(await dialog.locator('[data-value-run-row]').count(), 6, 'the dialog lists the six use cases of the run');
    assert.equal(await dialog.locator('[data-value-run-row][data-value-run-state="working"]').count(), 4, 'it shows the four being calculated now');
    assert.equal(await dialog.locator('[data-value-run-dialog-label]').innerText(), await bar.locator('[data-value-run-label]').innerText(), 'the dialog and the bar say the same n of N');
    await dialog.getByRole('button', { name: 'Run in background' }).click();
    await dialog.waitFor({ state: 'detached', timeout: 5000 });
    assert.equal(await page.locator('[data-value-run-progress]').count(), 1, 'the bar stays after Run in background');
    await page.waitForTimeout(300);
    assert.equal(inflight.now, 4, 'the four workers are still calculating after the dialog was hidden');
    await bar.getByRole('button', { name: 'Open' }).click();
    await dialog.waitFor({ timeout: 5000 });
    release();
    await dialog.locator('[data-value-run-row][data-value-run-state="working"]').first().waitFor({ state: 'detached', timeout: 15000 });
    assert.ok(await dialog.isVisible(), 'the dialog tracks the run live while it stays open');
    await dialog.getByRole('button', { name: /Run in background|Close/ }).first().click();
    assert.equal(await dialog.count(), 0, 'Run in background hides the dialog');
    assert.equal(await page.locator('[data-value-run-progress]').count(), 1, 'the bar above the cards stays');
  } finally { release(); await ui.close(); }
});
