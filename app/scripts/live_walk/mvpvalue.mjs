// REQ-484 live check on a built MVP App: it prices a resolved case from the value saved in Inspire and shows a per-user value-saved counter.
// Usage: --mvp-url <the built MVP App URL> --hash <build asset, e.g. index-BWby2VSo.js> --vp desktop|laptop [--value-sql <saved value read by SQL>].
// Rows: V00_asset_hash (the go/inspire App serves the build), V01_value_per_case (the chip tooltip prices one case), V02_user_counter (the chip shows the signed-in person's counter).
import { verdictValue, verdictValueSql } from './mvpValueChecks.mjs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
if (!a['mvp-url']) throw new Error('--mvp-url required');
const res = results(out, { walk: 'mvp-value', mvp: a['mvp-url'] });
const meta = {};
const browser = await launch();
const { page, log, viewport, theme } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1500);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length ? 'FAIL' : (r.rag || 'PASS');
  r.seconds = Math.round((Date.now() - t0) / 1000);
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport} err=${r.error || ''} cause=${r.cause || ''} con=${r.consoleErrors.length}`);
}
await row('V00_asset_hash', 'The go/inspire App serves the build asset', async () => {
  await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  const html = await page.content();
  meta.served = [...new Set(html.match(/index-[\w-]+\.js/g) || [])];
  return { rag: a.hash && meta.served.includes(a.hash) ? 'PASS' : 'FAIL', cause: `served ${meta.served.join(',')} want ${a.hash || '(none)'}` };
});
await row('V01_value_per_case', 'The built MVP prices one resolved case from the saved value', async () => {
  await page.goto(a['mvp-url'], { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  const chip = page.locator('[data-value-chip]').first();
  await chip.waitFor({ state: 'visible', timeout: 60000 });
  meta.chip = { text: (await chip.innerText()).replace(/\s+/g, ' '), title: (await chip.getAttribute('title')) || '' };
  return verdictValue(meta.chip).perCase;
});
await row('V02_user_counter', 'The built MVP shows a per-user value-saved counter', async () => verdictValue(meta.chip || {}).counter);
await row('V03_value_matches_sql', 'The chip prices a case at the value read by SQL (--value-sql)', async () => verdictValueSql(meta.chip || {}, a['value-sql']));
res.meta = meta; res.save();
await browser.close();
