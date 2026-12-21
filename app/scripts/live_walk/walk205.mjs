// REQ-205: every recorded See Demo replay (kinds-retail, nyctaxi, tpcds-retail) opens after the REQ-196 boot guard, on every demo page.
// Behaviour, not text presence: the Demo bar renders, the page body holds real content that differs per demo, no error boundary, no console or 4xx/5xx.
// Usage: walk205.mjs <name> -- --vp desktop|laptop
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'req-205' });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const DEMOS = ['kinds-retail', 'nyctaxi', 'tpcds-retail'];
const PAGES = ['review', 'build', 'build-bare', 'run', 'monitor', 'start'];
// The recorded MVP of each demo (backend/showcase/<id>.json.br mvps): a bare #/build opens whichever use case is next best, which may be unrecorded.
const MVP = JSON.parse(a.mvp || '{}');
const bodies = {};
for (const demo of DEMOS) {
  for (const p of PAGES) {
    const id = `REQ-205-${demo}-${p}`;
    const m = mark(log); const r = { id, demo, page: p, viewport, theme, failures: [] };
    try {
      const route = p === 'build' ? `build/${MVP[demo]}` : p === 'build-bare' ? 'build' : p;
      await page.goto(`${APP}/#/demo/${demo}/${route}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
      await page.waitForFunction(() => !document.querySelector('[role=status], .animate-spin'), null, { timeout: 60000 }).catch(() => {});
      await settle(page, 2500);
      const bar = await page.locator('[role=region][aria-label=Demo], [role=note][aria-label=Demo]').count();
      const text = (await page.locator('main, body').first().innerText()).replace(/\s+/g, ' ');
      r.barCount = bar; r.textLen = text.length; r.hash = await page.evaluate(() => location.hash);
      if (!bar) r.failures.push('no Demo bar');
      if (text.length < 300) r.failures.push(`page nearly empty (${text.length} chars)`);
      if (/something went wrong|unexpected error|could not load/i.test(text)) r.failures.push('error text on page');
      if (!r.hash.startsWith(`#/demo/${demo}/`) && p !== 'build-bare') r.failures.push(`left the demo: ${r.hash}`);
      if (p === 'review') {
        r.useCaseRows = (text.match(/\bAI\d+-UC\d+\b/g) || []).length;
        if (!r.useCaseRows) r.failures.push('review lists no use cases');
        bodies[demo] = text.slice(0, 2000);
      }
    } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
    r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${a.out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    r.rag = r.failures.length || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : 'PASS';
    res.rows.push(r); res.save();
    console.log(`${r.rag} ${id} bar=${r.barCount} len=${r.textLen} ${r.failures.join('; ')}`);
  }
}
const distinct = new Set(Object.values(bodies)).size;
const r = { id: 'REQ-205-distinct', viewport, theme, rag: distinct === DEMOS.length ? 'PASS' : 'FAIL', failures: distinct === DEMOS.length ? [] : [`only ${distinct} distinct review bodies of ${DEMOS.length}`] };
res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} ${r.failures.join('; ')}`);
await browser.close();
