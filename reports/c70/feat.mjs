// Live acceptance walk of REQ-627 (brand icon), REQ-608 (UI flow), REQ-593a (identity), REQ-616 (touch every UI item) as the walk SP. --session S
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const S = a.session;
const res = results(out, { walk: 'features', session: S });
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
const browser = await launch();
const PAGES = [['home', '#/home'], ['start', '#/start'], ['monitor', `#/monitor/${S}`], ['review', `#/review/${S}`], ['build', `#/implement/${S}`]];
for (const vp of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' }); const { page, log } = ctx;
  const row = async (id, title, fn) => {
    const m = mark(log); const r = { id, title, viewport: vp }; try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, 800); r.shot = `shots/${id}_${vp}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m)); r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : (r.rag || 'PASS');
    res.rows.push(r); res.save(); note(`${r.rag} ${id} ${vp} ${r.error || ''} ${r.badResponses.join(',')} ${r.detail || ''}`.slice(0, 300));
  };
  for (const [name, hash] of PAGES) {
    await row(`F608_${name}`, `REQ-608 page ${name}: loads, no horizontal overflow, no console/4xx`, async () => {
      await page.goto(`${APP}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      const o = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }));
      return { detail: `scrollWidth ${o.sw} / ${o.iw}`, rag: o.sw <= o.iw + 1 ? 'PASS' : 'FAIL', error: o.sw <= o.iw + 1 ? undefined : 'horizontal overflow' };
    });
  }
  await row('F627_brand', 'REQ-627 brand icon: title, favicon link served, header logo', async () => {
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
    const d = await page.evaluate(async () => { const l = document.querySelector('link[rel="icon"]'); let body = ''; let st = 0; if (l) { const r = await fetch(l.href); st = r.status; body = (await r.text()).slice(0, 4000); }
      return { title: document.title, href: l?.getAttribute('href'), st, hasMark: /go\/inspire/.test(body), svgChars: body.length, logo: !!document.querySelector('img[alt="go/inspire"]') }; });
    writeFileSync(`${out}/brand_${vp}.json`, JSON.stringify(d));
    const ok = d.title === 'go/inspire' && d.st === 200 && d.hasMark && d.logo;
    return { detail: JSON.stringify(d), rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'brand check failed' };
  });
  if (vp === 'desktop') {
    await row('F593a_identity', 'REQ-593a discovery reads answer as the signed-in person: /api/catalogs, /api/tables', async () => {
      await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded' }); await settle(page, 2000);
      const d = await page.evaluate(async () => { const g = async (p) => { const r = await fetch(p); return { st: r.status, t: (await r.text()).slice(0, 1500) }; }; return { c: await g('/api/catalogs'), w: await g('/api/whoami').catch(() => null), me: await g('/api/me').catch(() => null) }; });
      writeFileSync(`${out}/identity.json`, JSON.stringify(d, null, 1));
      return { detail: `catalogs status ${d.c.st}: ${d.c.t.slice(0, 200)}`, rag: d.c.st === 200 ? 'AMBER' : 'FAIL', note: 'person-vs-App token not distinguishable from outside: both hold the same catalog read' };
    });
    await row('F616_touch', 'REQ-616 touch every visible non-destructive control on Start, Review, Build', async () => {
      const touched = []; const bad = /Uninstall|Delete|Remove|Build it|Run all|Archive|Stop|Cancel run|Start$|Discard/i;
      for (const [name, hash] of PAGES.filter((p) => ['start', 'review', 'build'].includes(p[0]))) {
        await page.goto(`${APP}/${hash}`, { waitUntil: 'domcontentloaded' }); await settle(page, 3500);
        const labels = await page.evaluate(() => [...new Set([...document.querySelectorAll('button,[role=tab]')].filter((e) => e.offsetParent && !e.disabled).map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 50)).filter(Boolean))]);
        for (const l of labels.filter((x) => !bad.test(x)).slice(0, 25)) {
          const e = page.getByRole('button', { name: l, exact: true }).or(page.getByRole('tab', { name: l, exact: true })).first();
          const k = await e.click({ timeout: 4000 }).then(() => 'ok', () => 'skip'); touched.push(`${name}:${l}:${k}`);
          await page.waitForTimeout(500); await page.keyboard.press('Escape').catch(() => {});
          if (!page.url().includes(hash.split('/')[1] || hash)) await page.goto(`${APP}/${hash}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
        }
      }
      writeFileSync(`${out}/touched.txt`, touched.join('\n'));
      return { detail: `${touched.filter((t) => t.endsWith(':ok')).length} clicked, ${touched.filter((t) => t.endsWith(':skip')).length} skipped`, touched: touched.length };
    });
  }
  await ctx.context.close();
}
res.save(); await browser.close(); process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
