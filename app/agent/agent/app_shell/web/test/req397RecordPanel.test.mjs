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
}).routes;

// REQ-397: the record panel has one primary action, a short secondary row, and one compact owner/status/due/note form with one note box.
for (const vp of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`REQ-397: an open record panel at ${vp.width}x${vp.height} shows one primary action, a short secondary row and one note box`, async () => {
    const { page } = await openApp(browser, served.base, appInfo(DECIDE, 1, TABLE), { routes: routes(), hash: '#/n01_u05/work' });
    await page.setViewportSize(vp);
    await page.waitForFunction(() => document.querySelectorAll('.card--table tbody tr').length > 0);
    await page.locator('.cell-t').first().click();
    const drawer = page.locator('dialog.drawer');
    await drawer.locator('.dr-act').waitFor();
    assert.equal(await drawer.locator('.dr-act .btn--pri').count(), 1, 'one primary action');
    assert.deepEqual(await drawer.locator('.dr-act .dr-acts > *:visible').evaluateAll((els) => els.map((e) => e.textContent.trim())).then((t) => t.filter(Boolean)),
      ['Resolve', 'Not an issue', 'Later', 'More'], 'the secondary row is short; the rest sits behind More');
    assert.equal(await drawer.locator('textarea:visible').count(), 1, 'one note box');
    assert.equal(await drawer.locator('form.act-form').count(), 1, 'owner, status, due and note are one form');
    assert.equal(await drawer.getByRole('button', { name: 'Save action', exact: true }).count(), 1);
    await page.close();
  });
}
