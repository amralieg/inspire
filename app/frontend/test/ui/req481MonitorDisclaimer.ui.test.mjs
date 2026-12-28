import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const { full: FULL } = JSON.parse(readFileSync(new URL('../../../backend/lib/valueDisclaimer.json', import.meta.url), 'utf8'));
const HOUR = 60 * 60 * 1000;
const ago = (ms) => new Date(Date.now() - ms).toISOString();

const STEPS = [{ step_id: '1', session_id: '42', stage_name: 'Setup', step_name: 'Setup step', sub_step_name: '', status: 'ended_success', message: 'Setup done', progress_increment: 5,
  last_updated: ago(30 * 60 * 1000), result_json: {} }];

async function openMonitor(useCases) {
  const results = { run_status: 'success', quality_bar: { found: useCases.length, meets: useCases.length }, domains: useCases.length ? [{ domain_name: 'Customer', use_cases: useCases }] : [] };
  const mount = (app) => {
    app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', create_at: ago(HOUR), completed_percent: 100,
      completed_on: ago(20 * 60 * 1000), last_updated: ago(20 * 60 * 1000), processing_status: 'done', results_json: results } }));
    app.get('/api/inspire/steps', (_req, res) => res.json({ steps: STEPS }));
    app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'TERMINATED', result_state: 'SUCCESS',
      start_time: Date.now() - HOUR, end_time: Date.now() - 20 * 60 * 1000, tasks: [] }));
  };
  const ui = await openUi('monitor', {}, '', { mount });
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  return ui;
}

test('REQ-481 Monitor: the Discovery effort saved dollar figure carries the full value disclaimer above it', async () => {
  const ui = await openMonitor([{ No: 'N01-U01', Name: 'Forecast weekly demand', Priority: 'High' }, { No: 'N01-U02', Name: 'Spot late suppliers', Priority: 'Medium' }]);
  const { page } = ui;
  try {
    const box = page.locator('[data-consultant-saved]');
    await box.waitFor({ timeout: 20000 });
    assert.match(await box.innerText(), /\$/, 'the box shows a dollar figure');
    const disclaimer = page.locator('[data-value-disclaimer]');
    assert.equal(await disclaimer.count(), 1, 'one disclaimer on the page');
    assert.equal((await disclaimer.innerText()).trim(), FULL);
    assert.ok((await disclaimer.boundingBox()).y < (await box.boundingBox()).y, 'the disclaimer sits above the figure');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('REQ-481 Monitor must-keep: with no use cases there is no dollar figure and no disclaimer', async () => {
  const ui = await openMonitor([]);
  const { page } = ui;
  try {
    await page.waitForTimeout(3000);
    assert.equal(await page.locator('[data-value-disclaimer]').count(), 0);
    assert.equal(await page.locator('[data-consultant-saved]').count(), 0, 'no Discovery effort saved box');
  } finally { await ui.close(); }
});
