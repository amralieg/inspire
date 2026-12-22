// REQ-393 (Amr decision, REQ-392 option A): the built App's Agent page stays fully off: no nav item, no landing, no deep link.
// An Agentic build opens on its Work list. The row-named proof runs the real built page in a browser.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const options = (experience) => ({ options: { modify: false, replace_edits: false, decisions: true, alerts: false, experience } });

for (const experience of ['agentic', 'both', 'ui']) {
  test(`REQ-393: a '${experience}' App has no Agent page; a deep link to #/<page>/agent lands on ${experience === 'agentic' ? 'the dashboard' : 'Work'}`, async () => {
    const info = appInfo(options(experience));
    const pageId = info.pages[0].id;
    const { page, context } = await openApp(browser, served.base, info, { hash: `#/${pageId}/agent` });
    try {
      await page.locator('[data-mode-switch] [data-mode="screen"][aria-pressed="true"]').waitFor({ timeout: 20000 });
      assert.equal(await page.locator('[data-agent-page], [data-rail], nav.side').count(), 0, 'no Agent page, no rail');
      assert.match(page.url(), new RegExp(`#/${pageId}/${experience === 'agentic' ? 'dashboard' : 'work'}$`), 'the address falls back to the landing section');
    } finally {
      await context.close();
    }
  });
}
