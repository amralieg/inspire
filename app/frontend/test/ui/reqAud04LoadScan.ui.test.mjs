// REQ-AUD-04: permissions are scanned when the Build page loads, before the person clicks anything, so no "oops" appears mid-flow.
import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE, builtSpec, OWNER } from './implementFixtures.js';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

test('REQ-AUD-04: opening the Build page runs the access scan with no click, and the scan names the run', async () => {
  const log = { scans: [] };
  const answer = (req, res) => {
    log.scans.push({ method: req.method, url: req.url });
    res.json({ ok: true, identity: 'inspire-manual', checks: {}, features: {} });
  };
  const mount = (app) => { app.get('/api/inspire/implement/preflight', answer); app.post('/api/inspire/implement/preflight', answer); };
  const spec = builtSpec();
  const ui = await openUi('implement', {
    ...STUDIO_STATE,
    me: { userName: OWNER, displayName: 'Owner' },
    history: [{ session_id: '42', use_case_id: 'N01-U01', spec_version: 1, status: 'ready', change_classes: 'initial', created_by: OWNER,
      updated_at: '2026-10-25T04:00:00Z', spec_json: JSON.stringify(spec), app_name: 'churn-desk', asset_status: JSON.stringify({}) }],
  }, '', { mount });
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await until(() => log.scans.length >= 1, 'the access scan ran at page load, with no click');
    assert.ok(log.scans.every((c) => c.url.includes('session_id=42')), 'must-keep: every scan names the run');
  } finally {
    await ui.close();
  }
});
