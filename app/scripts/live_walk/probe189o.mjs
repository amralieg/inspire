// Probe of the built MVP page: lists the Genie and vibe controls (REQ-189, R06/R07). Usage: --session <id> --uc <use case id> --vp desktop|laptop
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args();
const res = results(a.out, { walk: 'probe189o', session: a.session });
const browser = await launch();
const { page } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
await page.goto(`${APP}/#/build/${a.session}/${a.uc}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
const info = await page.evaluate(() => ({
  text: document.body.innerText.replace(/\n+/g, ' / ').slice(0, 6000),
  buttons: [...document.querySelectorAll('button,a,[role=tab]')].map((e) => `${e.tagName}:${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60)}${e.href ? ' ->' + e.href.replace(location.origin, '').slice(0, 90) : ''}`).filter((s) => s.length > 3),
}));
res.meta = info; res.rows.push({ id: 'P', rag: 'PASS' }); res.save();
await page.screenshot({ path: `${a.out}/shots/probe_full.png`, fullPage: true }).catch(() => {});
await browser.close();
