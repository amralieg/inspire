import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { qualityBarCountText } from '../../src/lib/qualityBarWording.js';

test.after(closeBrowser);

const HOUR = 60 * 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();

// REQ-165: Monitor reads the same live run figures as Review, so a finished run shows one quality count on both pages,
// even when the count stored with the run (results_json.quality_bar) is stale.
test('Monitor shows the run figures count that Review shows, not the stale stored quality bar', async () => {
  const mount = (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: {
      session_id: '42', business_name: 'Acme Retail', create_at: ago(HOUR), completed_percent: 100, completed_on: ago(20 * 60 * 1000), last_updated: ago(20 * 60 * 1000),
      processing_status: 'done', results_json: { run_status: 'success', quality_bar: { found: 1, meets: 0, mode: 'Good' } } } }));
    app.get('/api/inspire/steps', (req, res) => res.json({ steps: [] }));
    app.get('/api/inspire/run-figures', (_req, res) => res.json({ total: 21, meets: 8, below: 13, high: 3 }));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'TERMINATED', result_state: 'SUCCESS',
      start_time: Date.now() - HOUR, end_time: Date.now() - 20 * 60 * 1000, tasks: [] }));
  };
  const ui = await openUi('monitor', {}, '', { mount });
  try {
    const counts = ui.page.locator('[data-testid="monitor-bar-counts"]');
    await counts.waitFor({ timeout: 15000 });
    await ui.page.waitForFunction((want) => document.querySelector('[data-testid="monitor-bar-counts"]')?.textContent.includes(want), qualityBarCountText(21, 8, 'Good'), { timeout: 15000 });
    assert.equal((await counts.innerText()).trim(), qualityBarCountText(21, 8, 'Good'));
  } finally {
    await ui.close();
  }
});
