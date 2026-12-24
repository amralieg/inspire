// REQ-1543 run name is the Monitor heading, visible without scrolling at 1440x900 and 390x844.
// REQ-1546 no More menu: every item that was in it is a visible button.
// REQ-1555 Stage durations show busy time, not first-to-last write. REQ-1556 one label for the use case generation stage.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const MINUTE = 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();
let n = 0;
const step = (stage, minsAgo, extra = {}) => ({ step_id: String(++n), session_id: '42', stage_name: stage, step_name: `${stage} step ${n}`, sub_step_name: '',
  status: 'ended_success', message: 'ok', progress_increment: 5, last_updated: ago(minsAgo * MINUTE), result_json: {}, ...extra });
const RUN_NAME = 'Inspire Discover 2026-12-20';
const LIVE = { life_cycle_state: 'RUNNING', start_time: Date.now() - 60 * MINUTE, tasks: [] };

function backend(steps) {
  return (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', create_at: ago(70 * MINUTE),
      completed_percent: 50, completed_on: null, last_updated: ago(MINUTE), processing_status: 'processing' } }));
    app.get('/api/inspire/steps', (req, res) => res.json({ steps: req.query.since ? [] : steps }));
    app.get('/api/inspire/stage-durations', (_req, res) => res.json({ stages: [{ name: 'Setup', ms: 40000 }, { name: 'Use Cases Generation', ms: 30000 }, { name: 'Use Case Generation', ms: 20000 }, { name: 'Review', ms: 45000 }] }));
    app.post('/api/inspire/ack', (_req, res) => res.json({ success: true }));
    app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: RUN_NAME, run_page_url: 'https://workspace.example.com/#job/1/run/777', ...LIVE }));
  };
}
const STEPS = () => [step('Setup', 59), step('Use Cases Generation', 50), step('Use Case Generation', 49.5),
  // Review: two quick bursts 47 minutes apart; the work is one minute.
  step('Review', 48), step('Review', 47.5), step('Review', 1), step('Review', 0.5)];

async function open(size) {
  const ui = await openUi('monitor', {}, '', { mount: backend(STEPS()) });
  await ui.page.setViewportSize(size);
  await ui.page.locator('[data-monitor-hero]').first().waitFor({ timeout: 25000 });
  return ui;
}

for (const size of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  test(`REQ-1543 the run name is the Monitor heading, in view at ${size.width}x${size.height}`, async () => {
    const ui = await open(size);
    try {
      const h1 = ui.page.locator('h1');
      await h1.filter({ hasText: RUN_NAME }).waitFor({ timeout: 25000 });
      assert.equal(await h1.count(), 1);
      const box = await h1.boundingBox();
      assert.ok(box && box.y >= 0 && box.y + box.height <= size.height, `heading is above the fold: ${JSON.stringify(box)}`);
    } finally { await ui.close(); }
  });

  test(`REQ-1546 no More menu; Run log and Stage durations are visible buttons at ${size.width}x${size.height}`, async () => {
    const ui = await open(size);
    try {
      const { page } = ui;
      assert.equal(await page.getByRole('button', { name: /^More$/ }).count(), 0, 'no More menu');
      for (const name of ['Run log', 'Stage durations']) {
        const b = page.getByRole('button', { name, exact: true });
        await b.waitFor({ timeout: 25000 });
        assert.ok(await b.isVisible(), `${name} is a visible button`);
      }
    } finally { await ui.close(); }
  });
}

test('REQ-1555 and REQ-1556 Stage durations count busy time and name the generation stage once', async () => {
  const ui = await open({ width: 1440, height: 900 });
  try {
    const { page } = ui;
    await page.getByRole('button', { name: 'Stage durations', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.waitFor({ timeout: 25000 });
    const rows = await dialog.locator('li').allInnerTexts();
    const review = rows.find((r) => /^Review/.test(r));
    assert.ok(review, `a Review row: ${rows}`);
    assert.match(review, /\b(?:[0-9]|[1-5][0-9])s$|^Review\s+1m \d+s$/m, `Review shows about a minute of work, not 47 minutes: ${review}`);
    assert.ok(!/4\d m|4\dm/.test(review), `no idle time counted: ${review}`);
    const generation = rows.filter((r) => /^Use Cases? Generation/.test(r));
    assert.equal(generation.length, 1, `one generation row: ${rows}`);
    assert.match(generation[0], /^Use Case Generation/);
  } finally { await ui.close(); }
});
