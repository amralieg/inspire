// REQ-350 (Amr 16 Nov): the generated App shows no Agent link, and an agentic App opens on Work. Real built App served by the harness.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const options = (experience) => ({ options: { modify: false, replace_edits: false, decisions: true, alerts: false, experience } });

test('REQ-350: an agentic App has no Agent link in the top bar or the avatar menu, and a deep link to Agent lands on Work', async () => {
  const info = appInfo(options('agentic'));
  const pageId = info.pages[0].id;
  const { page, context } = await openApp(browser, served.base, info, { hash: `#/${pageId}/agent` });
  try {
    await page.locator('[data-mode-switch] [data-mode="screen"][aria-pressed="true"]').waitFor({ timeout: 20000 });
    assert.match(page.url(), new RegExp(`#/${pageId}/work$`), 'the Agent deep link falls back to Work');
    assert.equal(await page.locator('[data-rail], nav.side, [data-agent-page]').count(), 0, 'no rail and no Agent page');
    await page.locator('[data-avatar-menu] button').first().click();
    const menu = page.getByRole('menu');
    await menu.waitFor({ state: 'visible' });
    const items = (await menu.getByRole('menuitem').allInnerTexts()).map((t) => t.trim());
    const bar = (await page.locator('header.top [data-mode]').allInnerTexts()).map((t) => t.trim());
    assert.ok(items.length + bar.length > 0, 'the normal entries are there');
    assert.deepEqual([...bar, ...items].filter((l) => /agent/i.test(l)), [], 'no entry names Agent');
  } finally { await context.close(); }
});
