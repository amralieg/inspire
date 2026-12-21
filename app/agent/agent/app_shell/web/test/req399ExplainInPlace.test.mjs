import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { CURRENT, DECIDE, HISTORY, ROWS, SUMMARY, TABLE, appInfo, lister, openApp, serveDist, tracked } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const routes = () => tracked({
  records: lister(ROWS, { actions: true, changes: true, summary: SUMMARY }),
  'records/history': ({ json, url }) => {
    const key = url.searchParams.get('record_key');
    const i = ROWS.findIndex((r) => r.record_key === key);
    const current = { ...CURRENT, ...ROWS[i], valid_from_us: String(200 + i), action_owner: null, action_status: 'New' };
    return json(200, { ...HISTORY, record_key: key, versions: [current], current });
  },
  'genie/explain': ({ json }) => json(200, { conversation_id: 'c1', message_id: 'm1', question: 'Explain' }),
}).routes;

const openRecord = async () => {
  const { page, seen } = await openApp(browser, served.base, appInfo(DECIDE, 1, TABLE), { routes: routes(), hash: '#/n01_u05/work' });
  await page.waitForFunction(() => document.querySelectorAll('.card--table tbody tr').length > 0);
  await page.locator('.cell-t').first().click();
  await page.locator('dialog.drawer[open] .dr-act').first().waitFor();
  return { page, seen };
};

// REQ-399: Explain fills the Why it is flagged block in place; the Genie side panel does not open.
test('REQ-399: Explain fills the Why block in place and never opens the Genie panel', async () => {
  const { page, seen } = await openRecord();
  assert.equal(await page.locator('aside[aria-label="Ask Genie"]').count(), 0, 'the Genie panel is closed before Explain');
  await page.getByRole('region', { name: 'Why it is flagged' }).getByRole('button', { name: 'Explain' }).click();
  await page.locator('dialog.drawer[open] [data-explained]').waitFor();
  await page.waitForTimeout(1500);
  assert.equal(await page.locator('aside[aria-label="Ask Genie"]').count(), 0, 'Explain does not open the Genie panel');
  assert.deepEqual(seen.errors.filter((e) => !/favicon|Failed to load resource/.test(e)), []);
});

// REQ-399: an in-place Explain does not write its question or answer into the Genie thread.
test('REQ-399: an in-place Explain is not echoed into the Genie conversation', async () => {
  const { page, seen } = await openRecord();
  await page.getByRole('region', { name: 'Why it is flagged' }).getByRole('button', { name: 'Explain' }).click();
  await page.locator('[data-explained]').first().waitFor();
  await page.keyboard.press('Escape');
  await page.locator('[data-mode-switch] [data-mode="genie"]').click();
  await page.locator('[data-genie-full]').waitFor({ state: 'visible' });
  await page.waitForTimeout(800);
  const thread = await page.locator('[data-genie-full] .g-log').innerText();
  assert.ok(!thread.includes('Explain “'), `the Genie thread shows no in-place Explain, got: ${thread.slice(0, 120)}`);
  assert.deepEqual(seen.errors.filter((e) => !/favicon|404|Failed to load resource/.test(e)), []);
});
