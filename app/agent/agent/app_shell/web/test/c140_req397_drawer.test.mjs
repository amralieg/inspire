import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, TABLE, appInfo, openApp, serveDist, tracked } from './harness.mjs';

let served;
let browser;
let base;
before(async () => { served = await serveDist(); base = served.base; browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

test('REQ-397 the record panel shows one primary action, a short row, one compact form and one note box', async () => {
  const { routes } = tracked();
  const { page, seen, context } = await openApp(browser, base, appInfo(DECIDE, 1, TABLE), { routes, clock: new Date('2026-10-27T09:30:00Z'), hash: '#/n01_u05/work', ready: '.cell-t' });
  try {
    await page.locator('.cell-t').first().click();
    const drawer = page.locator('dialog.drawer');
    await drawer.locator('.dr-act').waitFor();
    const row = drawer.locator('.dr-acts');
    assert.equal(await row.locator('.btn--pri').count(), 1, 'one primary action');
    const direct = (await row.locator(':scope > button:not([data-act="more"])').allInnerTexts()).map((t) => t.trim());
    assert.ok(direct.length <= 3, `a short secondary row, got ${direct.join(' | ')}`);
    for (const word of ['Give to someone', 'Draft', 'Ask Genie to fix', 'Could not fix']) assert.ok(!direct.some((t) => t.includes(word)), `${word} sits under More`);
    await row.locator('[data-act="more"]').click();
    const menu = (await page.getByRole('menuitem').allInnerTexts()).map((t) => t.trim());
    assert.ok(menu.some((t) => t.includes('Give to someone')), `More keeps Give to someone: ${menu.join(' | ')}`);
    assert.equal(await drawer.locator('form.act-form').count(), 1, 'one compact Action form');
    assert.equal(await drawer.locator('[name="action_note"]').count(), 1, 'one note box');
    assert.equal(await drawer.getByText('Add a note').count(), 0, 'no separate Add a note block');
    assert.deepEqual(seen.errors, []);
  } finally {
    await context.close();
  }
});
