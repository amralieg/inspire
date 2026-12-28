// Probe the built MVP App: /api/app status, nav links, page text, one screenshot per viewport. Args: --out DIR
import { args, APP, launch, openContext, settle } from './walklib.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const a = args(); mkdirSync(`${a.out}/shots`, { recursive: true });
const browser = await launch(); const out = [];
for (const viewport of ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport });
  const r = { viewport };
  try {
    await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    r.url = page.url(); r.text = (await page.locator('body').innerText()).replace(/\n+/g, ' / ').slice(0, 1500);
    r.links = await page.locator('a,button,[role=tab]').evaluateAll(l => l.map(e => (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 40) + '|' + (e.getAttribute('href') || '')).slice(0, 60));
    r.api = await page.evaluate(async () => { const x = await fetch('/api/app'); return { s: x.status, b: (await x.text()).slice(0, 600) }; });
    r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href*=css]')].map(e => e.src || e.href));
    await page.screenshot({ path: `${a.out}/shots/probe_${viewport}.png` });
  } catch (e) { r.error = String(e.message).slice(0, 400); }
  r.log = log; out.push(r);
}
writeFileSync(`${a.out}/results.json`, JSON.stringify(out, null, 1)); await browser.close();
