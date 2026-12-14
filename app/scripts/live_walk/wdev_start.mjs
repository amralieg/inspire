// REQ-070 walkdev: /api/defaults on the installed build, and C67 start-page route/page sync (wizard steps, Back, browser back/forward).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'wdev-start' });
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 400); }
  await settle(page, 1000); r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m)); r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS'); res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}
// which page is shown: wizard step id, start landing, home or other
const shown = (page) => page.evaluate(() => {
  const w = document.querySelector('[data-wiz-step]'); const t = document.body.innerText || '';
  return { hash: location.hash, step: w ? w.getAttribute('data-wiz-step') : null,
           home: /Get Started/.test(t) && !w, startLanding: /Start New Discovery/.test(t) && !w, chars: t.trim().length };
});
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' }); const { page } = ctx;
  if (vp === 'desktop') await row(ctx, 'DEFAULTS', '/api/defaults reports the dev build; wizard skipped', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    const d = await page.evaluate(async () => { const r = await fetch('/api/defaults'); return { status: r.status, body: (await r.text()).slice(0, 1500) }; });
    writeFileSync(`${out}/defaults.json`, d.body);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    return { defaultsStatus: d.status, defaults: d.body.slice(0, 700), assets, rag: d.status === 200 ? 'PASS' : 'FAIL' };
  });
  await row(ctx, 'R05', `C67 #/start steps, Back, browser back/forward stay in sync (${vp})`, async () => {
    const trace = []; const snap = async (what) => { await settle(page, 1500); trace.push({ what, ...(await shown(page)) }); };
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await snap('goto #/home');
    const gs = page.getByRole('button', { name: 'Get Started' }); if (await gs.count()) { await gs.first().click(); await snap('Get Started'); }
    const sw = page.getByRole('button', { name: 'Start New Discovery' });
    if (await sw.count()) { await sw.first().click(); await snap('Start New Discovery'); }
    const biz = page.getByLabel('Business Name', { exact: true });
    if (await biz.count()) await biz.fill('Route walk');
    for (let i = 0; i < 2; i++) { const n = page.getByRole('button', { name: 'Next', exact: true }); if (await n.count() && !(await n.isDisabled())) { await n.click(); await snap(`Next ${i + 1}`); } }
    for (let i = 0; i < 2; i++) { const b = page.getByRole('button', { name: /^Back/ }); if (await b.count()) { await b.first().click(); await snap(`Back ${i + 1}`); } }
    for (let i = 0; i < 1; i++) { await page.goBack().catch(() => {}); await snap(`browser back ${i + 1}`); }
    for (let i = 0; i < 1; i++) { await page.goForward().catch(() => {}); await snap(`browser forward ${i + 1}`); }
    writeFileSync(`${out}/R05_trace_${vp}.json`, JSON.stringify(trace, null, 1));
    const blank = trace.filter((t) => t.chars < 40);
    // sync: a #/start hash must show a start page (landing or wizard step), a #/home hash must show home; never blank, never a hash with no page
    const off = trace.filter((t) => (/#\/start/.test(t.hash) && !(t.step || t.startLanding)) || (/#\/home/.test(t.hash) && !t.home));
    return { trace: trace.map((t) => `${t.what}: ${t.hash} step=${t.step} home=${t.home} landing=${t.startLanding} chars=${t.chars}`), blank: blank.length, outOfSync: off.map((t) => t.what),
      rag: blank.length || off.length ? 'FAIL' : 'PASS' };
  });
  await ctx.context.close();
}
await browser.close();
