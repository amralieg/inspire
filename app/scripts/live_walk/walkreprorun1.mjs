// c96 reprorun1 (branch only): open Review for --session at the viewport(s), capture the raw /api/inspire/sessions bodies, every /api/ request with its status, console and the page text.
// Usage: node walkreprorun1.mjs --out DIR [--session ID] [--vps desktop,laptop]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const res = results(out, { walk: 'reprorun1', session: a.session || '' });
const browser = await launch();
for (const vp of String(a.vps || 'desktop,laptop').split(',')) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
  const { page, log } = ctx;
  const calls = [];
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (!u.pathname.startsWith('/api/')) return;
    const rec = { status: r.status(), method: r.request().method(), url: u.pathname + u.search };
    if (u.pathname === '/api/inspire/sessions') { try { rec.body = await r.text(); } catch (e) { rec.body = `unreadable: ${e.message}`; } }
    calls.push(rec);
  });
  const hash = a.session ? `#/review/${a.session}` : '#/review';
  await page.goto(`${APP}/${hash}`, { waitUntil: 'domcontentloaded' });
  await settle(page, 15000);
  const text = await page.evaluate(() => document.body.innerText).catch(() => '');
  await page.screenshot({ path: `${out}/shots/C96-MVP-REVIEW-NORUN_${vp}_light.png`, fullPage: false });
  const noRun = /No review yet/i.test(text);
  res.rows.push({ id: `C96-MVP-REVIEW-NORUN_${vp}`, viewport: vp, rag: noRun ? 'FAIL' : 'PASS', noReviewYet: noRun, text: text.slice(0, 1500), calls, ...log });
  res.save();
  await ctx.context.close();
}
await browser.close();
writeFileSync(`${out}/done.txt`, 'done');
