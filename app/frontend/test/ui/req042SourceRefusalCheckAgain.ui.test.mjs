import test from 'node:test';
import assert from 'node:assert/strict';
import { OWNER, STUDIO_STATE, builtSpec } from './implementFixtures.js';
import { BUILD_IT, closeBrowser, expandBuild, openSettings, openUi, toSummary } from './uiSupport.mjs';

test.after(closeBrowser);

const APP_TOKEN = 'tok';
const PERSON = 'person-tok';
const VIBE = 'Answer in euros\nCount returns by week';

const publishedRow = () => ({
  session_id: '42', use_case_id: 'N01-U01', spec_version: 1, status: 'ready', change_classes: 'initial', created_by: OWNER,
  updated_at: '2026-10-25T04:00:00Z', spec_json: JSON.stringify(builtSpec()), app_name: 'churn-desk', asset_status: JSON.stringify({}),
});

const scim = ({ token, path }) => (path.includes('/scim/v2/Me')
  ? [token === APP_TOKEN ? { displayName: 'inspire-manual', applicationId: 'app-sp-id' } : { userName: OWNER, displayName: 'Owner' }]
  : undefined);

async function openAtSummary(overrides, { change }) {
  const ui = await openUi('implement', {
    ...STUDIO_STATE, me: { userName: OWNER, displayName: 'Owner' }, history: [publishedRow()], workspace: scim, ...overrides,
  });
  const { page } = ui;
  try {
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    await expandBuild(page);
    await openSettings(page);
    if (change) {
      await page.getByRole('region', { name: 'Vibes', exact: true }).getByRole('textbox', { name: 'Vibes for the MVP', exact: true }).fill(VIBE, { timeout: 15000 });
    }
    await toSummary(page);
  } catch (e) {
    await ui.close();
    throw e;
  }
  return ui;
}

test('C47-CUJ-C-F09: Check again on the source refusal re-runs the preflight and, once the owner granted, clears the refusal and offers Build (REQ-042)', async () => {
  const live = { fixed: false };
  const ui = await openAtSummary({ tokenKind: 'app', forwardedToken: PERSON, abacUnreadable: (token) => token === APP_TOKEN && !live.fixed }, { change: true });
  const { page } = ui;
  try {
    const preflights = [];
    page.on('request', (r) => { if (r.url().includes('/api/inspire/implement/preflight')) preflights.push(r.url()); });
    await page.locator('[data-source-refused]').waitFor({ timeout: 20000 });
    assert.equal(await page.getByRole('button', { name: BUILD_IT, exact: true }).count(), 0, 'no Build button beside the refusal');
    const before = preflights.length;
    live.fixed = true;
    await page.locator('[data-source-refused]').locator('xpath=..').getByRole('button', { name: 'Check again', exact: true }).click({ timeout: 5000 });
    await page.getByRole('button', { name: BUILD_IT, exact: true }).waitFor({ timeout: 20000 });
    assert.ok(preflights.length > before, 'Check again sent a fresh preflight');
    assert.equal(await page.locator('[data-source-refused]').count(), 0, 'the refusal is cleared');
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
