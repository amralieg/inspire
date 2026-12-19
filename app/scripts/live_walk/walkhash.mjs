// Reads the served asset names of the installed App (hash = build check). Usage: --out DIR
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle, APP } from './walklib.mjs';
const a = args(); const out = a.out; mkdirSync(out, { recursive: true });
const browser = await launch(); const res = {};
for (const vp of ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  res[vp] = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => e.getAttribute('src') || e.getAttribute('href')));
  res[vp + '_log'] = log;
}
await browser.close(); writeFileSync(`${out}/served_hash.json`, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res.desktop));
