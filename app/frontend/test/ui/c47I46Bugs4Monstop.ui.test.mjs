// C47-CUJ-A-L-MONSTOP (walk A, low): a run the user stopped must not carry data-status "active" or hero data-state "running".
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);
const HOUR = 3600 * 1000;
const mount = (app) => {
  app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Acme Retail', completed_percent: 41, completed_on: null, processing_status: 'done' } }));
  app.get('/api/inspire/steps', (_req, res) => res.json({ steps: [] }));
  app.post('/api/inspire/ack', (_req, res) => res.json({ success: true }));
  app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
  app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', life_cycle_state: 'TERMINATED', result_state: 'CANCELED', state_message: 'Run cancelled.', start_time: Date.now() - HOUR, end_time: Date.now() - HOUR / 2, tasks: [] }));
};

test('C47-CUJ-A-L-MONSTOP: a stopped run reads stopped on the status card and the hero, never active or running', async () => {
  const ui = await openUi('monitor', {}, '', { mount });
  try {
    const card = ui.page.locator('[data-testid="monitor-status"]');
    await card.getByText('Stopped', { exact: true }).waitFor({ timeout: 15000 });
    await ui.page.locator('[data-monitor-hero][data-state="stopped"]').waitFor({ timeout: 15000 });
    assert.equal(await card.getAttribute('data-status'), 'stopped');
    assert.equal(await ui.page.locator('[data-monitor-hero][data-state="running"]').count(), 0);
  } finally { await ui.close(); }
});
