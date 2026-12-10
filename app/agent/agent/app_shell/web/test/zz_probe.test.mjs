import { test, before, after } from 'node:test';
import { chromium } from 'playwright';
import { appInfo, chartsDrawn, openApp, serveDist } from './harness.mjs';
let served, browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });
const scan = () => {
  const W = window.innerWidth; const out = { W, sw: document.documentElement.scrollWidth, over: [], top: [] };
  const d = (e) => e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '');
  for (const e of document.querySelectorAll('body *')) { const r = e.getBoundingClientRect(); if (r.width && r.right > W + 1) out.over.push(`${d(e)} l=${Math.round(r.left)} r=${Math.round(r.right)} w=${Math.round(r.width)}`); }
  out.over = out.over.slice(0, 14);
  const t = document.querySelector('header.top'); if (t) for (const c of t.children) { const r = c.getBoundingClientRect(); out.top.push(`${d(c)} w=${Math.round(r.width)} r=${Math.round(r.right)}`); }
  return out;
};
for (const [name, hash, info] of [['dash', '#/n01_u05/dashboard', appInfo({ layout: 'sidebar' }, 2)], ['dash-default', '#/n01_u05/dashboard', appInfo()]]) {
  test('PROBE ' + name, async () => {
    const { page, context } = await openApp(browser, served.base, info, { width: 390, height: 844 });
    await page.goto(`${served.base}${hash}`); await page.waitForTimeout(2500);
    console.log('PROBE ' + name + ' ' + JSON.stringify(await page.evaluate(scan)));
    await page.locator('[data-mode=genie]').click().catch(() => {}); await page.waitForTimeout(1200);
    console.log('PROBE ' + name + ' genie ' + JSON.stringify(await page.evaluate(scan)));
    await context.close();
  });
}
