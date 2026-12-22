import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, TABLE, appInfo, openApp, pageData, serveDist, actBody } from './harness.mjs';

let served;
let browser;

before(async () => {
  served = await serveDist();
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  served?.close();
});

const BATCH = 'd'.repeat(32);

test('Merge group then the drawer shows Unmerge group at once,', async () => {
  const rows = (body) => pageData(body.filters).records.rows.slice(0, 4).map((r, i) => ({ ...r, community: 'C1', _inspire_version: String(100 + i) }));
  const records = ({ route, json, seen }) => {
    const body = route.request().postDataJSON();
    seen.records.push(body);
    const all = rows(body);
    return json(200, { rows: all, total: all.length, offset: 0, limit: body.limit || 25, actions: true, changes: false, summary: null, errors: {} });
  };
  const act = ({ route, json }) => {
    const body = actBody(route);
    const patches = body.record_keys.map((k, i) => ({ record_key: k, _inspire_version: String(200 + i), _inspire_owner: null, _inspire_status: 'Done', _inspire_choice: 'merge',
      _inspire_snooze: null, _inspire_closed_by: 'sam.roe@example.com', _inspire_closed_at: '2026-11-15T01:27:00Z', _inspire_closed_batch: BATCH,
      _inspire_closed_undo: false, _inspire_closed_can_undo: true }));
    return json(200, { written: body.record_keys, conflicts: [], conflicts_count: 0, left_out: 0, batch_id: BATCH, rows: patches });
  };
  const info = appInfo({ ...DECIDE }, 1, { ...TABLE }, 'examples/entity_matching.json');
  const { page, context } = await openApp(browser, served.base, info, { routes: { records, 'records/act': act } });
  try {
    await page.evaluate(() => { location.hash = `#/${location.hash.split('/')[1]}/work`; });
    await page.locator('.card--table tbody tr .cell-t').first().waitFor({ timeout: 20000 });
    await page.locator('.cell-t').first().click();
    await page.locator('dialog[open] [data-group-merge]').click();
    await page.locator('dialog[open] [data-group-confirm]').click();
    await page.locator('dialog[open] [data-group-unmerge]').waitFor({ timeout: 15000 });
  } finally {
    await context.close();
  }
});
