// c52 b64: C23/F20 on a SHARED App (run with submit_walk --app <shared App>). Read-only. --other <url of a second generated App> for the symmetry row.
import { args, launch, openContext, settle, results, mark, since, THEMES, APP } from './walklib.mjs';
const a = args(); const out = a.out; const res = results(out, { walk: 'c52_c23shared' });
const browser = await launch(); const host = new URL(APP).host; const other = String(a.other || '').replace(/\/$/, '');
async function items(page, url) {
  await page.goto(url + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.locator('[data-ready]').first().waitFor({ state: 'visible', timeout: 60000 }); await settle(page, 2500);
  const sw = page.locator('[data-switcher]'); await sw.waitFor({ state: 'visible' });
  const enabled = await sw.isEnabled(); const api = await page.evaluate(async () => { const r = await fetch('./api/app', { credentials: 'same-origin' }); return (await r.json()).siblings || []; });
  let list = []; if (enabled) { await sw.click(); await page.locator('[data-siblings]').waitFor({ state: 'visible', timeout: 15000 }); list = await page.locator('[data-siblings] a[data-sibling]').evaluateAll((l) => l.map((x) => ({ id: x.getAttribute('data-sibling'), name: x.innerText.trim(), host: new URL(x.href).host }))); }
  return { enabled, api: api.length, list };
}
for (const viewport of ['desktop', 'phone']) for (const theme of THEMES) {
  const ctx = await openContext(browser, { viewport, theme }); const { page, log } = ctx;
  for (const [id, url, expectHost] of [['C23S_switcher', APP, null], ['C23S_symmetry', other, host]]) {
    if (!url) continue; const m = mark(log); const r = { id, viewport, theme, url: new URL(url).host }; 
    try { const x = await items(page, url); Object.assign(r, x, { hosts: [...new Set(x.list.map((i) => i.host))] });
      const ownHost = new URL(url).host; r.rag = x.enabled && x.api > 0 && x.list.length > 0 && !x.list.some((i) => i.host === ownHost) && (!expectHost || x.list.some((i) => i.host === expectHost)) ? 'PASS' : 'FAIL';
    } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.rag = 'FAIL'; }
    r.shot = `shots/${id}_${viewport}_${theme}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {}); Object.assign(r, since(log, m));
    res.rows.push(r); res.save(); console.log(`${r.rag} ${id} ${viewport}/${theme} enabled=${r.enabled} api=${r.api} listed=${r.list?.length} ${r.error || ''}`);
  }
  await ctx.context.close();
}
await browser.close();
