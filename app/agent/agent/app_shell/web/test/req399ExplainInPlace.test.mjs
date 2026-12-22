import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { TABLE, appInfo, openApp, serveDist, tracked } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const ANSWER = 'This record is flagged because its discount is above the rule.';

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  test(`REQ-399: Explain on a record fills Why it is flagged in place and opens no Genie panel at ${width}x${height}`, async () => {
    const asked = [];
    const { routes } = tracked({
      'genie/explain': ({ route, json }) => { asked.push(route.request().postDataJSON()); return json(200, { conversation_id: 'c1', message_id: 'm1', question: 'q' }); },
      'genie/message': ({ json }) => json(200, { state: 'done', text: ANSWER, sql: '', columns: [], rows: [], truncated: false }),
    });
    const info = appInfo({ options: { modify: true, replace_edits: false, decisions: false } }, 1, TABLE);
    const { page, seen, context } = await openApp(browser, served.base, info, { routes, hash: '#/n01_u05/work', width, height });
    await page.waitForFunction(() => document.querySelector('.card--table tbody .cell-t'));
    await page.locator('.cell-t').first().click();
    const drawer = page.locator('dialog.drawer');
    await drawer.getByRole('button', { name: /^Explain/ }).first().click();
    await drawer.locator('[data-explained="done"]').waitFor({ timeout: 15000 });
    assert.equal(asked.length, 1, 'one explain request');
    assert.match(await drawer.locator('section[aria-label="Why it is flagged"] [data-explained="done"]').innerText(), /discount is above the rule/);
    assert.equal(await page.locator('aside.genie, [data-genie-full]').count(), 0, 'no Genie panel opened');
    assert.equal(await page.locator('.g-col .g-msg, [data-genie-column]').count(), 0, 'nothing written to a Genie thread');
    assert.deepEqual(seen.errors, []);
    await context.close();
  });
}
