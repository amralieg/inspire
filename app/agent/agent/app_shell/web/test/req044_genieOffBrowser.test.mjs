import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, GENIE_OFF as OFF_PANEL, openApp, pageData, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

const LEAK = 'The Genie Agent is not ready: space 01ef2a3b-4c5d-6e7f-8a9b-0c1d2e3f4a5b failed in /opt/venv/lib/python3.11/site-packages/x.py\nTraceback (most recent call last):\n  File "/opt/venv/app.py", line 3, in <module>\nValueError: boom';
const WORST = { id: 'worst', title: 'Worst categories', hint: 'The categories that lost the most.', dataset: 'trend',
  columns: [{ column: 'category', label: 'Category', format: 'text' }, { column: 'loss', label: 'Loss', format: 'currency', currency: 'USD' }] };
const ROWS = [{ category: 'Books', loss: 300000 }, { category: 'Music', loss: 260000 }];
const routes = { page: ({ route, json }) => json(200, { ...pageData(route.request().postDataJSON().filters), tables: { worst: { columns: [], rows: ROWS, truncated: false } } }) };

test('REQ-044: with Genie forced off and a note carrying a UUID, a Python path and a traceback, the opened Ask Genie panel shows the plain sentence only', async () => {
  const info = appInfo({ genie: null, genie_note: LEAK }, 1, { tables: [WORST] });
  const { page, seen, context } = await openApp(browser, served.base, info, { hash: `#/${info.pages[0].id}/dashboard`, routes });
  await page.waitForFunction(() => document.querySelectorAll('section.card--table tbody tr').length >= 2);
  await page.getByRole('button', { name: /^Ask Genie about /i }).first().click();
  const panel = page.locator(`aside.genie ${OFF_PANEL}`);
  await panel.waitFor();
  const shown = (await page.locator('aside.genie').innerText()).replace(/\s+/g, ' ');
  assert.match(shown, /The Genie Agent is not ready: space failed in/);
  assert.doesNotMatch(shown, /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-/i);
  assert.doesNotMatch(shown, /\/opt|site-packages|\.py|python3/);
  assert.doesNotMatch(shown, /Traceback|ValueError|File "/);
  assert.equal(await page.locator('form.ask-box').count(), 0);
  assert.deepEqual(seen.errors, []);
  await context.close();
});
