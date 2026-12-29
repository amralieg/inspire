import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, TABLE, appInfo, openApp, serveDist, until } from './harness.mjs';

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

const ANSWER = 'It is flagged because the amount is far above the usual range.';

test('REQ-399: Explain in a record panel fills Why it is flagged in place, opens no Genie panel and writes no thread', async () => {
  const asked = [];
  const routes = {
    'genie/explain': ({ route, json }) => { asked.push(route.request().postDataJSON()); return json(200, { conversation_id: 'c1', message_id: 'm1', question: 'q' }); },
    'genie/message': ({ json }) => json(200, { state: 'done', text: ANSWER, sql: 'SELECT 1', columns: [], rows: [], truncated: false }),
  };
  const { page, context } = await openApp(browser, served.base, appInfo({ ...DECIDE }, 1, { ...TABLE }, 'examples/entity_matching.json'), { routes });
  try {
    await page.locator('[data-mode="screen"]').click();
    await page.locator('.card--table tbody tr .cell-t').first().click({ timeout: 20000 });
    const drawer = page.locator('dialog[open]');
    await drawer.waitFor({ timeout: 15000 });
    const why = drawer.getByRole('region', { name: 'Why it is flagged' });
    await why.getByRole('button', { name: /^Explain/ }).click();
    await why.getByText(ANSWER).waitFor({ timeout: 15000 });
    assert.equal(asked.length, 1, 'one explain request was sent');
    assert.equal(await page.locator('aside.genie').count(), 0, 'the Genie panel did not open');
    assert.equal(await page.locator('[data-genie-full]').count(), 0, 'Genie did not take the page');
    assert.equal(await page.locator('.msg--genie').count(), 0, 'the answer was not written to a Genie thread');
  } finally {
    await context.close();
  }
});
