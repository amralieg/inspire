// Probe (c104w30r4s): list tabs, buttons and text of the App root, and of any tab it offers. Read-only.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle } from './walklib.mjs';
const a = args(); const browser = await launch(); const { page, log } = await openContext(browser, { viewport: 'desktop', theme: 'light' });
const out = { assets: [], tabs: {} };
const snap = async () => page.evaluate(() => ({ url: location.href, text: document.body.innerText.slice(0, 1500), buttons: [...document.querySelectorAll('button,[role=tab],a')].map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 60) }));
await page.goto(APP + (a.route || '/'), { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
out.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
out.root = await snap();
await page.screenshot({ path: `${a.out}/root.png` });
const tabs = await page.locator('[role=tab]').allInnerTexts();
for (const t of tabs.slice(0, 12)) { await page.getByRole('tab', { name: t.trim() }).first().click().catch(() => {}); await settle(page, 2500); out.tabs[t.trim()] = await snap(); await page.screenshot({ path: `${a.out}/tab_${t.trim().replace(/\W+/g, '_')}.png` }); }
out.log = log;
writeFileSync(`${a.out}/probe.json`, JSON.stringify(out, null, 1)); console.log(JSON.stringify(out).slice(0, 6000));
await browser.close();
