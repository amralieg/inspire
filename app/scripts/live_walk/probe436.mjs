// REQ-436 probe: list the runs/sessions the App already holds (links to #/review/<id>).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
results(out, { walk: 'probe436' });
const browser = await launch();
const { page } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const dump = [];
for (const r of ['/', '/#/history', '/#/runs']) {
  await page.goto(APP + r, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  dump.push(`## ${r} url=${page.url()}`);
  dump.push(await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((e) => e.getAttribute('href')).join('\n')));
  dump.push((await page.locator('body').innerText()).slice(0, 1500));
}
writeFileSync(`${out}/probe436.txt`, dump.join('\n'));
await browser.close();
