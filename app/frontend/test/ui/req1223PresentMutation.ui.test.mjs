// REQ-1223 (PRESENT; same fix as REQ-C65-005): the Monitor "Add sample rows on the Generate data page" link is a 24 px target at both viewports.
// req1223_req65005MonitorReview.ui.test.mjs holds the must-keep on the real page; this file adds the planted must-fail: the same page with the
// link squeezed to 16 px in the browser (a stub of the page with the behaviour broken, nothing written into src) is caught by the same probe.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const VIEWPORTS = [[1440, 900], [1280, 800]];
const NAME = 'Add sample rows on the Generate data page';
const EMPTY = ['airline.passenger.bookings', 'airline.passenger.flights'];
const results = { run_status: 'warning', quality_bar: { mode: 'High', found: 6, meets: 0, below: 6, empty_tables: EMPTY, message: 'm' }, domains: [], delivery_order: [] };

async function monitorLink(width, height) {
  const ui = await openUi('monitor', { results, useCases: [] }, '&run=none', { mount: (app) => {
    app.get('/api/inspire/session', (_q, res) => res.json({ session: { session_id: '42', business_name: 'airlines', create_at: new Date(Date.now() - 5400000).toISOString(),
      processing_status: 'done', completed_percent: 100, completed_on: new Date().toISOString(), last_updated: new Date().toISOString(), results_json: results } }));
    app.get('/api/inspire/steps', (_q, res) => res.json({ steps: [] }));
    app.post('/api/inspire/ack', (_q, res) => res.json({ success: true }));
  } });
  await ui.page.setViewportSize({ width, height });
  const link = ui.page.getByRole('button', { name: NAME });
  await link.waitFor({ timeout: 10000 });
  return { ui, link };
}
const smallTargets = async (page) => JSON.parse(await page.evaluate(PROBE)).smallTargets;

test('REQ-1223 must-keep: the real Monitor link passes the 24 px probe at both viewports', async () => {
  for (const [w, h] of VIEWPORTS) {
    const { ui } = await monitorLink(w, h);
    try { assert.deepEqual(await smallTargets(ui.page), [], `${w}x${h}`); } finally { await ui.close(); }
  }
});

test('REQ-1223 planted: the link squeezed to 16 px is caught by the probe at both viewports', async () => {
  for (const [w, h] of VIEWPORTS) {
    const { ui, link } = await monitorLink(w, h);
    try {
      await link.evaluate((el) => { el.style.setProperty('min-height', '0', 'important'); el.style.setProperty('height', '16px', 'important'); el.style.setProperty('padding', '0', 'important'); });
      const small = await smallTargets(ui.page);
      assert.ok(small.length > 0, `${w}x${h}: a 16 px link was not reported as a small target`);
    } finally { await ui.close(); }
  }
});
