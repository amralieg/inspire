import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
const EMPTY = ['airline.passenger.bookings', 'airline.passenger.flights'];
const results = { run_status: 'warning', quality_bar: { mode: 'High', found: 6, meets: 0, below: 6, empty_tables: EMPTY, message: 'm' }, domains: [], delivery_order: [] };
const NAME = 'Add sample rows on the Generate data page';

async function openMonitor() {
  const ui = await openUi('monitor', { results, useCases: [] }, '&run=none', { mount: (app) => {
    app.get('/api/inspire/session', (_q, res) => res.json({ session: { session_id: '42', business_name: 'airlines', create_at: new Date(Date.now() - 5400000).toISOString(),
      processing_status: 'done', completed_percent: 100, completed_on: new Date().toISOString(), last_updated: new Date().toISOString(), results_json: results } }));
    app.get('/api/inspire/steps', (_q, res) => res.json({ steps: [] }));
    app.post('/api/inspire/ack', (_q, res) => res.json({ success: true }));
  } });
  await ui.page.setViewportSize({ width: 1280, height: 800 });
  const link = ui.page.getByRole('button', { name: NAME });
  await link.waitFor({ timeout: 10000 });
  return { ui, link };
}

test('REQ-1223 must-keep: the real Monitor link is at least 24 px tall and the probe reports no small target', async () => {
  const { ui, link } = await openMonitor();
  try {
    assert.ok((await link.boundingBox()).height >= 24);
    assert.deepEqual((await probe(ui.page)).smallTargets, []);
  } finally { await ui.close(); }
});

test('REQ-1223 must-fail: the real link planted back at 16 px is caught by the same probe', async () => {
  const { ui, link } = await openMonitor();
  try {
    await link.evaluate((el) => { el.style.setProperty('min-height', '0', 'important'); el.style.setProperty('height', '16px', 'important'); el.style.setProperty('padding', '0', 'important'); });
    assert.ok((await link.boundingBox()).height < 24);
    assert.notDeepEqual((await probe(ui.page)).smallTargets, []);
  } finally { await ui.close(); }
});
