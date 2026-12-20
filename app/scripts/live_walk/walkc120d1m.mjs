// c120d1: after a Discover run launched WITH a row filter, open Build MVP: REQ-389 (filter text on the wizard steps) and REQ-486 (final Build press keeps a "Starting your build" cover until the Build page shows progress). PRESSES the final build button once per run: a real build.
// Usage: walkc120d1m.mjs <name> -- --session <id> --vp desktop|laptop --filter-text visa [--press]
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { discoverEnd } from './walkpick.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'c120d1m', session: a.session });
const browser = await launch();
const { page, log, viewport } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const dlg = page.locator('[role=dialog]:visible').last();
const m = mark(log); const r = { id: 'c120d1_mvp', viewport, steps: [] };
const text = () => page.locator('body').innerText();
try {
  await page.goto(`${APP}/#/monitor/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const t0 = Date.now(); let end = '';
  while (Date.now() - t0 < 40 * 60000) {
    await page.waitForTimeout(30000);
    const jl = (/Databricks job: ([^\n]+)/.exec(await text()) || [])[1] || '?';
    end = discoverEnd(jl, null); r.jobLine = jl;
    if (end) break;
    if (/\b(Review|Build MVP)\b/.test(jl)) break;
  }
  r.discoverEnd = end || 'still running'; r.waitedMin = Math.round((Date.now() - t0) / 60000);
  if (!end) throw new Error(`WAITING Discover session ${a.session} not finished after ${r.waitedMin} min (job: ${r.jobLine})`);
  await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  r.served = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()));
  await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 90000 });
  if (a.uc) {
    r.rowClick = await page.evaluate((frag) => {
      const boxes = [...document.querySelectorAll('input[type=checkbox]')].filter((b) => (b.getAttribute('aria-label') || '').startsWith('Select ') && (b.getAttribute('aria-label') || '').includes(frag));
      for (const box of boxes) {
        let el = box.parentElement;
        while (el && el !== document.body) {
          const own = [...el.querySelectorAll('input[type=checkbox]')].filter((b) => (b.getAttribute('aria-label') || '').startsWith('Select ') && b.getAttribute('aria-label') !== 'Select all');
          const btn = [...el.querySelectorAll('button')].find((b) => /^(Re)?build MVP/i.test(b.innerText.trim()));
          if (own.length === 1 && btn) { btn.scrollIntoView(); btn.click(); return `clicked "${btn.innerText.trim()}" for ${box.getAttribute('aria-label')}`; }
          el = el.parentElement;
        }
      }
      return 'no row button found';
    }, String(a.uc));
    if (!/^clicked/.test(r.rowClick)) throw new Error(r.rowClick);
  } else await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click();
  await dlg.waitFor({ state: 'visible', timeout: 30000 });
  for (let k = 0; k < 14; k++) {
    await page.getByText(/Loading the (steps|use case)/).first().waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {});
    if (a.advanced && (await dlg.locator('[data-build-choice=advanced]').count())) { await dlg.locator('[data-build-choice=advanced] input').click(); await page.waitForTimeout(1500); r.advancedChosen = true; }
    for (const f of await dlg.getByRole('button', { name: /How people start|Who uses|Data filters|Focus on|Advanced|Row filters|Data/i }).all()) { if ((await f.getAttribute('aria-expanded').catch(() => null)) === 'false') await f.click().catch(() => {}); }
    await page.waitForTimeout(1500);
    const txt = (await dlg.innerText().catch(() => '')).replace(/\n+/g, ' / ');
    if (a.drop && !r.drop && (await dlg.locator('[data-discover-filters]').count())) {
      const chips = () => dlg.locator('[data-scope-chip]').count(); const d = { step: k, chipsBefore: await chips() };
      await page.screenshot({ path: `${out}/shots/c120d1_drop0_${viewport}.png` }).catch(() => {});
      await dlg.locator('[data-scope-chip-remove]').first().click(); await page.waitForTimeout(1200); d.chipsAfterRemove = await chips();
      await page.screenshot({ path: `${out}/shots/c120d1_drop1_removed_${viewport}.png` }).catch(() => {});
      const restore = dlg.locator('[data-discover-filters-restore]'); d.restoreShown = await restore.count();
      if (d.restoreShown) { await restore.click(); await page.waitForTimeout(1200); d.chipsAfterRestore = await chips(); }
      await dlg.locator('[data-whole-data]').click(); await page.waitForTimeout(1200);
      d.wholeNote = (await dlg.locator('[data-whole-data-note]').count()) ? (await dlg.locator('[data-whole-data-note]').innerText()).trim() : ''; d.chipsAfterWhole = await chips();
      d.wholePressed = await dlg.locator('[data-whole-data]').getAttribute('aria-pressed');
      await page.screenshot({ path: `${out}/shots/c120d1_drop2_whole_${viewport}.png` }).catch(() => {});
      d.rag = d.chipsBefore > 0 && d.chipsAfterRemove < d.chipsBefore && d.restoreShown && d.chipsAfterRestore === d.chipsBefore && d.wholeNote && d.chipsAfterWhole === 0 ? 'PASS' : 'FAIL';
      r.drop = d; r.req389drop = d.rag;
    }
    r.steps.push({ k, hasFilter: txt.toLowerCase().includes(String(a['filter-text'] || 'visa').toLowerCase()), text: txt.slice(0, 1200) });
    await page.screenshot({ path: `${out}/shots/c120d1_step${k}_${viewport}.png` }).catch(() => {});
    if (/All Good, Build it Now/.test(txt)) { r.finalText = txt.slice(0, 1500); break; }
    const n = dlg.getByRole('button', { name: /^Next/ });
    for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
    if (!(await n.count())) break;
    await n.first().click(); await page.waitForTimeout(2500);
  }
  r.req389 = r.drop ? r.drop.rag : 'FAIL'; r.filterOnSteps = r.steps.filter((s) => s.hasFilter).map((s) => s.k); r.dataStepSeen = r.steps.some((s) => /Data & results|reads from each table/.test(s.text));
  if (a.press) {
    const btn = dlg.getByRole('button', { name: /All Good, Build it Now/ });
    await btn.waitFor({ timeout: 20000 });
    for (let w = 0; w < 20 && (await btn.isDisabled()); w++) await page.waitForTimeout(2000);
    r.pressEnabled = !(await btn.isDisabled());
    await btn.click(); const p0 = Date.now(); const samples = [];
    while (Date.now() - p0 < 90000) {
      const cover = await page.locator('[data-build-starting]').count(); const dl = await page.locator('[role=dialog]:visible').count();
      const url = page.url().replace(APP, ''); const body = await text();
      samples.push({ ms: Date.now() - p0, cover, dialogs: dl, url: url.slice(0, 60) });
      if (/#\/(build|mvp)/.test(url) && cover === 0 && /progress|Building|ready/i.test(body)) break;
      await page.waitForTimeout(500);
    }
    r.press = samples.filter((_, i) => i % 6 === 0).slice(0, 40);
    await page.screenshot({ path: `${out}/shots/c120d1_afterpress_${viewport}.png` }).catch(() => {});
    const first = samples.slice(0, 4);
    const gap = samples.filter((s) => s.ms < (samples.at(-1)?.ms ?? 0) - 1500).some((s) => s.cover === 0 && s.dialogs === 0 && !/#\/(build|mvp)/.test(s.url));
    r.req486 = first.every((s) => s.cover > 0 || s.dialogs > 0) && !gap ? 'PASS' : 'FAIL'; r.finalUrl = page.url().replace(APP, '');
  }
} catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
Object.assign(r, since(log, m)); res.rows.push(r); res.save();
console.log(`${r.error ? 'FAIL' : 'DONE'} ${r.id} ${viewport} req389=${r.req389} req486=${r.req486} err=${r.error || ''} bad=${(r.badResponses || []).join(',')} con=${(r.consoleErrors || []).length}`);
await browser.close();
process.exit(r.error || r.req389 === 'FAIL' || r.req389drop === 'FAIL' || r.req486 === 'FAIL' ? 1 : 0);
