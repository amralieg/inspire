import test from 'node:test';
import assert from 'node:assert/strict';
import { built } from './implementFixtures.js';
import { CURRENT_BUILD, closeBrowser, idle, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const CLEAN = 'Predict churn';
const DOUBLED = `${CLEAN}${CLEAN}`;
const LATER = 'Not reliable yet: run 333333333333333 stopped before it wrote any record: the newest pickup is 2016-02-29, older than the freshness limit';

function staleLabelRoute() {
  return async (page) => {
    await page.route(/\/api\/inspire\/usecases\?/, async (route) => {
      const response = await route.fetch();
      const body = await response.json();
      const rows = (body.usecases || []).filter((row) => String(row.id) !== 'N01-U01');
      rows.push({ id: 'N01-U01', session_id: 42, use_case: CLEAN, Name: CLEAN, original_name: CLEAN, name_with_technique: DOUBLED, user_use_case_name: null });
      await route.fulfill({ response, json: { ...body, usecases: rows } });
    });
  };
}

test('REQ-155: the Build card of an MVP whose results are not trusted yet shows the stored name, never a joined generated label', async () => {
  const row = built();
  const stamped = { ...row, asset_status: JSON.stringify({ ...JSON.parse(row.asset_status), built_with: CURRENT_BUILD }) };
  const ui = await openUi('implement', { history: [stamped], buildStamp: CURRENT_BUILD, moneySummary: [{ not_reliable: LATER, updated_at: '2026-11-05T01:00:00Z' }] }, '', { init: staleLabelRoute() });
  const { page } = ui;
  try {
    await until(async () => (await page.getByText('MVP built, results not trusted yet').count()) > 0, 'the tile to say results are not trusted', 15000);
    await idle(page);
    const text = await page.locator('body').innerText();
    assert.ok(!text.includes(DOUBLED), 'no doubled title on the Build page');
    assert.ok(text.includes(CLEAN), 'the stored name shows');
  } finally {
    await ui.close();
  }
});
