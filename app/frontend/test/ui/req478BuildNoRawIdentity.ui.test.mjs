import test from 'node:test';
import assert from 'node:assert/strict';
import { OWNER, STUDIO_STATE, builtSpec } from './implementFixtures.js';
import { closeBrowser, expandBuild, openSettings, openUi, toSummary } from './uiSupport.mjs';

test.after(closeBrowser);

const PREFLIGHT = '/api/inspire/implement/preflight';
const RAW = 'app-1a2b3c4d my-app';
const BANNED = [/app-[a-z0-9]{4,}/i, /service principal/i, /\bSP\b/, /GRANT /, /MANAGE/];

test('REQ-478: the Build step the person reads shows no raw app identity, principal, GRANT or MANAGE text even when the checks answer with one', async () => {
  const spec = builtSpec();
  const ok = (what) => ({ ok: true, detail: what });
  const mount = (app) => app.post(PREFLIGHT, (_req, res) => res.json({
    ok: true, identity: RAW,
    checks: { warehouse: ok('ran'), output: { ...ok('written'), identity: RAW }, app_access: ok('the App can read the result') },
    features: {},
  }));
  const ui = await openUi('implement', {
    ...STUDIO_STATE,
    me: { userName: OWNER, displayName: 'Owner' },
    history: [{ session_id: '42', use_case_id: 'N01-U01', spec_version: 1, status: 'ready', change_classes: 'initial', created_by: OWNER,
      updated_at: '2026-10-25T04:00:00Z', spec_json: JSON.stringify(spec), app_name: 'churn-desk', asset_status: JSON.stringify({}) }],
  }, '', { mount });
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await expandBuild(page);
    await openSettings(page);
    await page.getByRole('region', { name: 'Vibes', exact: true }).getByRole('textbox', { name: 'Vibes for the MVP', exact: true }).fill('Answer in euros', { timeout: 15000 });
    await toSummary(page);
    await page.locator('[data-access-verdict="pending"]').waitFor({ state: 'detached', timeout: 25000 });
    await page.locator('[data-access-verdict]:not([data-access-verdict="pending"])').first().waitFor({ timeout: 30000 });
    const text = await page.locator('body').innerText();
    assert.ok(text.length > 200, 'the Build summary rendered');
    for (const re of BANNED) assert.doesNotMatch(text, re, `the Build step shows ${re}`);
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
