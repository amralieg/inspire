// REQ-205: every recorded See Demo replay (kinds-retail, nyctaxi, tpcds-retail) opens after the REQ-196 boot guard, on every demo page.
// Behaviour, not text presence: the Demo bar renders, the page body holds real content that differs per demo, no error boundary, no console or 4xx/5xx.
// Usage: walk205.mjs <name> -- --vp desktop|laptop
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const res = results(a.out, { walk: 'req-205' });
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const DEMOS = ['kinds-retail', 'nyctaxi', 'tpcds-retail'];
const PAGES = a.only ? String(a.only).split(',') : ['review', 'build', 'build-bare', 'run', 'monitor', 'start'];
// The recorded MVP of each demo (backend/showcase/<id>.json.br mvps): a bare #/build opens whichever use case is next best, which may be unrecorded.
const MVP = JSON.parse(a.mvp || '{}');
// Titles of the recorded use cases per demo (the review shows each use case by its title, never its internal id AI01-UC01).
const TITLES = JSON.parse(a.titles || '{}');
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
        const want = TITLES[demo] || [];
        const norm = (t) => t.toLowerCase().replace(/\s+/g, ' ');
        const body = norm(text);
        const shown = want.filter((t) => body.includes(norm(t)));
        r.useCaseRows = shown.length; r.recordedTitles = want.length; r.shownTitles = shown.slice(0, 5);
        // Never weaker than "a review item is shown": the demo must list recorded titles, at least min(5, recorded) of them, and the names must be real.
        if (!want.length) r.failures.push('no recorded titles given to the walk');
        else if (shown.length < Math.min(5, want.length)) r.failures.push(`review shows ${shown.length} of ${want.length} recorded use case titles (need ${Math.min(5, want.length)})`);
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
if (PAGES.includes('review')) {
const distinct = new Set(Object.values(bodies)).size;
const r = { id: 'REQ-205-distinct', viewport, theme, rag: distinct === DEMOS.length ? 'PASS' : 'FAIL', failures: distinct === DEMOS.length ? [] : [`only ${distinct} distinct review bodies of ${DEMOS.length}`] };
res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} ${r.failures.join('; ')}`);
}
await browser.close();
