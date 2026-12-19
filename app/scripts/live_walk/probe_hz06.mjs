// hz06 read-only probe of a generated App: pages, records, money words, compare phrases. Args: --genapp URL --out dir [--vp desktop|laptop] [--route #/x]
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle } from './walklib.mjs';
const a = args(); mkdirSync(`${a.out}/shots`, { recursive: true });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const base = String(a.genapp).replace(/[#?].*$/, '').replace(/\/$/, '');
const info = { base, pages: {} };
const grab = async (label) => {
  const t = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
  info.pages[label] = { url: page.url(), text: t.slice(0, 1800), hits: (t.match(/(Could save|Could gain|Gain|Loss \(at risk\)|ranks? \d+ of \d+|Top \d+|\$[\d,]+)[^.]{0,50}/g) || []).slice(0, 15) };
  await page.screenshot({ path: `${a.out}/shots/probe_${label}_${a.vp || 'desktop'}.png` });
};
await page.goto(`${base}/?onboard=0&tour=off${a.route || '#/'}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
await grab('home');
info.dom = await page.evaluate(() => ({
  hrefs: [...document.querySelectorAll('a[href]')].map((e) => e.getAttribute('href')).slice(0, 40),
  tabs: [...document.querySelectorAll('[role=tab],[role=menuitem],nav button,header button')].map((e) => (e.getAttribute('aria-label') || e.innerText).trim().slice(0, 40)).slice(0, 40),
  datas: [...new Set([...document.querySelectorAll('*')].flatMap((e) => e.getAttributeNames().filter((n) => n.startsWith('data-'))))].slice(0, 80),
}));
info.log = log;
writeFileSync(`${a.out}/probe.json`, JSON.stringify(info, null, 1));
await browser.close(); console.log('done');
