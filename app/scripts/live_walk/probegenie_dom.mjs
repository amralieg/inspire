// Probe: ask the table question at the laptop viewport and print the real DOM of the answer (tables, headers, scroll containers).
import * as lib from './walklib.mjs';
const a = lib.args();
const browser = await lib.launch();
const { page } = await lib.openContext(browser, { viewport: 'laptop', theme: 'light' });
await page.goto(lib.APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
await lib.settle(page, 4000);
const j = await page.evaluate(async () => (await (await fetch('/api/app')).json()));
const pid = j.pages?.[0]?.id;
await page.goto(`${lib.APP}/#/${encodeURIComponent(pid)}/genie`, { waitUntil: 'domcontentloaded' });
await lib.settle(page, 3000);
await page.getByLabel('Your question').fill('Show a table of 5 customer records with their name, match score and status.');
await page.getByRole('button', { name: 'Send' }).click();
await page.locator('.msg--genie').first().waitFor({ timeout: 30000 });
await page.locator('.msg--genie .dots').first().waitFor({ state: 'detached', timeout: 240000 }).catch(() => {});
await page.waitForTimeout(3000);
const info = await page.evaluate(() => {
  const m = document.querySelector('.msg--genie');
  const q = (s) => m.querySelectorAll(s).length;
  const counts = Object.fromEntries(['table', 'thead', 'th', 'tbody tr', '[role=columnheader]', '[role=table]', '[role=grid]', '[role=row]', '[role=cell]', '.tbl-wrap', '.msg-t', 'tr'].map((s) => [s, q(s)]));
  const scrollers = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)).map((e) => `${e.tagName}.${String(e.className).slice(0, 40)} sh=${e.scrollHeight} ch=${e.clientHeight} st=${e.scrollTop}`);
  return { counts, scrollers, html: m.outerHTML.replace(/\s+/g, ' ').slice(0, 5000) };
});
console.log('PROBE', JSON.stringify(info));
await page.screenshot({ path: `${a.out}/probe.png` }).catch(() => {});
await browser.close();
