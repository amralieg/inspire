// wkx6: wizard walk for REQ-604, REQ-617, REQ-642, REQ-643 (and the Data-step access states of REQ-522). One viewport per run.
// Usage: --vp desktop|laptop --path choose|find --tables c.s.t1,... [--catalog c] [--launch] [--noapp c.s.t]
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { tickTables, waitNextEnabled } from './walkpick.mjs';

const a = args(); const out = a.out; const vp = a.vp || 'desktop'; const path = a.path || 'choose';
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = (TABLES[0] || '..').split('.');
const res = results(out, { walk: `wkx6-${path}-${vp}`, vp, path });
const browser = await launch();
const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
const { page, log } = ctx;
const bodies = []; page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const body = () => page.locator('body').innerText();
const evidence = {};
// one row: fn returns { rag, detail }; a throw is FAIL; one screenshot named by row id and viewport
async function row(id, fn) {
  const m = mark(log); const r = { id: `${id}_${path}`, viewport: vp }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.rag = 'FAIL'; r.error = String(e.message).split('\n')[0].slice(0, 400); }
  r.shot = `shots/${id}_${path}_${vp}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m)); r.seconds = Math.round((Date.now() - t0) / 1000);
  if (r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) r.rag = 'FAIL';
  r.rag = r.rag || 'PASS'; res.rows.push(r); res.bodies = bodies; res.evidence = evidence; res.save(); note(`${r.rag} ${r.id} ${r.detail || r.error || ''}`.slice(0, 300));
  return r;
}
const next = async (label) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, label); await b.click(); await settle(page, 2500); };
const step = async () => page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => null);
try {
  await row('W01_start', async () => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    evidence.assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()));
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 2500);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk wkx6'); await next('start');
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next('path'); }
    const t = await body(); evidence.startText = t.replace(/\s+/g, ' ').slice(0, 400);
    const adv = /AI.enhanced|Advanced instruction/i.test(t);
    return { rag: adv ? 'FAIL' : 'PASS', detail: `step=${await step()} advanced/AI-enhanced shown on the happy path: ${adv}` };
  });
  if (path === 'choose') {
    await row('W03_data', async () => {
      await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
      await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
      await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
      await page.getByRole('button', { name: `Expand ${CAT}.${SCH}`, exact: true }).click(); await settle(page, 4000);
      if (a.noapp) { await page.getByRole('button', { name: `Expand ${String(a.noapp).split('.').slice(0, 2).join('.')}`, exact: true }).click(); await settle(page, 4000); }
      if (a.noapp) { // REQ-522: a table the person can read but the App cannot
        const rows = await page.locator('[data-grid-row]').evaluateAll((es) => es.map((e) => `${e.getAttribute('data-grid-row')}|${e.getAttribute('data-grid-state') || ''}|${e.innerText.replace(/\s+/g, ' ').slice(0, 160)}`));
        evidence.noappRows = rows.filter((r) => r.startsWith(String(a.noapp)) || /cannot read|Request access/i.test(r)).slice(0, 6);
      }
      await tickTables(page, TABLES, a.unreadable); await settle(page, 2000);
      evidence.selectionText = (await body()).replace(/\s+/g, ' ').slice(0, 300);
      return { detail: `ticked ${TABLES.length} tables` };
    });
    if (a.noapp) await row('REQ-522_access', async () => {
      const t = (await body()); const hit = /go\/inspire cannot read this table yet\. Request access for go\/inspire|Request access/i.test(t) || (evidence.noappRows || []).some((r) => /Request access|cannot read/i.test(r));
      return { rag: hit ? 'PASS' : 'FAIL', detail: `app-unreadable rows: ${JSON.stringify(evidence.noappRows)}` };
    });
  } else {
    await row('W03_find', async () => {
      // find is the default kind (clicking its card un-selects it); scope is whole catalog or Choose catalogs (ScopeStep, REQ-587)
      if ((await page.locator('[data-wiz-kind=find]').getAttribute('aria-pressed')) !== 'true') { await page.locator('[data-wiz-kind=find]').click(); await settle(page, 2000); }
      await page.getByRole('radio', { name: /Choose catalogs/ }).or(page.getByRole('button', { name: /Choose catalogs/ })).first().click(); await settle(page, 2000);
      await page.getByRole('button', { name: 'Clear all' }).click(); await settle(page, 1000);
      await page.locator(`[data-wiz-scope-catalog="${CAT}"] input`).check(); await settle(page, 1500);
      evidence.scopeText = (await body()).replace(/\s+/g, ' ').slice(0, 300);
      await next('data');
      return { detail: `step=${await step()}` };
    });
  }
  const classifySeen = {};
  await row('W04_classify', async () => {
    if (path === 'choose') await next('data');
    await page.locator('[data-wiz-step=tree]').first().waitFor({ state: 'visible', timeout: 60000 });
    // REQ-604: while classifying, a progress bar and no "takes a minute" text; Select all / Deselect all on the page
    const t0 = Date.now(); let bar = false, minute = false, pickedSchema = false, classifySeenNote = '';
    while (Date.now() - t0 < 240000) {
      const t = await body();
      bar = bar || (await page.locator('[role=progressbar]:visible').count()) > 0;
      minute = minute || /takes a minute|a minute or/i.test(t);
      if (!(await page.getByRole('button', { name: 'Next', exact: true }).isDisabled())) break;
      // find path: a catalog over 100 tables is classified "unsure, left out", so include the fixture schema by hand (Classify is meant to be edited)
      if (path === 'find' && !pickedSchema && (await page.locator('[data-tree-min]').count()) && !(await page.locator('[role=progressbar]:visible').count())) {
        const ex = page.locator(`[data-tree-expand="${CAT}"]`); if ((await ex.getAttribute('aria-expanded')) !== 'true') await ex.click(); await page.waitForTimeout(1500);
        await page.getByRole('checkbox', { name: `Select ${CAT}.${SCH}`, exact: true }).check(); await page.waitForTimeout(500);
        await page.locator('[data-tree-list=out]').getByRole('button', { name: 'Include selected', exact: true }).click(); pickedSchema = true; await page.waitForTimeout(1500);
        classifySeenNote = `included ${CAT}.${SCH} by hand: ${(await page.locator('[data-tree-totals]').innerText().catch(() => '')).slice(0, 80)}`;
      }
      await page.waitForTimeout(1500);
    }
    const sel = await page.locator("[data-tree-list=in]").getByRole("button", { name: "Select all", exact: true }).count(); const desel = await page.locator("[data-tree-list=in]").getByRole("button", { name: "Deselect all", exact: true }).count();
    let toggled = 'not tried';
    if (sel && desel) { const cbs = page.locator('[data-wiz-step=tree] input[type=checkbox]'); const count = (n) => cbs.evaluateAll((l) => l.filter((x) => x.checked).length);
      await page.locator("[data-tree-list=in]").getByRole("button", { name: "Deselect all", exact: true }).click(); await page.waitForTimeout(800); const z = await count();
      await page.locator("[data-tree-list=in]").getByRole("button", { name: "Select all", exact: true }).click(); await page.waitForTimeout(800); const all = await count(); toggled = `after Deselect all ${z} ticked, after Select all ${all} ticked`; }
    Object.assign(classifySeen, { bar, minute, sel, desel, toggled, note: classifySeenNote }); evidence.classify = classifySeen;
    return { rag: sel && desel && !minute ? 'PASS' : 'FAIL', detail: `progressbar seen while waiting: ${bar}; "takes a minute" text: ${minute}; Select all/Deselect all buttons ${sel}/${desel}; ${toggled}` };
  });
  await row('W05_links', async () => { await next('classify'); await page.locator('[data-wiz-step=links]').first().waitFor({ state: 'visible', timeout: 60000 });
    await page.waitForTimeout(5000); const t = await body(); evidence.linksText = t.replace(/\s+/g, ' ').slice(0, 400); return { detail: 'links step shown without a manual run click; text: ' + evidence.linksText.slice(0, 160) }; });
  await row('REQ-642_filters', async () => {
    await next('links'); await page.locator('[data-wiz-step=filters]').first().waitFor({ state: 'visible', timeout: 60000 });
    const t = await body(); evidence.filtersText = t.replace(/\s+/g, ' ').slice(0, 500);
    const has = /filter/i.test(t);
    return { rag: has ? 'PASS' : 'FAIL', detail: `filters step visible (data-wiz-step=filters); text: ${evidence.filtersText.slice(0, 200)}` };
  });
  await row('REQ-604_domains', async () => {
    await next('filters'); await page.locator('[data-wiz-step=domains]').first().waitFor({ state: 'visible', timeout: 60000 });
    const t0 = Date.now(); const snaps = []; let bar = false, tilesWhileBusy = 0, dedupe = '', failure = '';
    while (Date.now() - t0 < 270000) {
      const t = await body(); bar = bar || (await page.locator('[role=progressbar]:visible').count()) > 0;
      tilesWhileBusy = Math.max(tilesWhileBusy, await page.locator('[data-domain]').count());
      if (snaps.length < 12) snaps.push(`${Math.round((Date.now() - t0) / 1000)}s ${t.replace(/\s+/g, ' ').slice(0, 140)}`);
      const d = await page.locator('[data-domains-dedupe]').count() ? await page.locator('[data-domains-dedupe]').innerText() : ''; if (d) dedupe = d;
      if (/model did not return domains/i.test(t)) failure = 'The model did not return domains';
      if (!(await page.getByRole('button', { name: 'Next', exact: true }).isDisabled())) break;
      await page.waitForTimeout(1500);
    }
    writeFileSync(`${out}/domains_snaps_${path}_${vp}.txt`, snaps.join('\n')); evidence.domains = { bar, tilesWhileBusy, dedupe, failure, tiles: await page.locator('[data-domain]').count(), summary: await page.locator('[data-wiz-domains-summary]').innerText().catch(() => '') };
    return { rag: failure || !evidence.domains.tiles ? 'FAIL' : 'PASS', detail: JSON.stringify(evidence.domains) };
  });
  await row('W08_review', async () => {
    await next('domains'); await page.locator('[data-wiz-step=review]').first().waitFor({ state: 'visible', timeout: 60000 }); await page.waitForTimeout(4000);
    const t = await body(); evidence.reviewText = t.replace(/\s+/g, ' ').slice(0, 500);
    return { detail: `review shown; ${evidence.reviewText.slice(0, 160)}` };
  });
  if (a.launch) await row('REQ-617_launch', async () => {
    const m = page.getByRole('button', { name: 'Deselect all', exact: true }); if (await m.count()) { await m.click(); await page.getByRole('checkbox', { name: /^Run / }).first().check(); }
    await page.locator('[data-wiz-start]').click();
    for (let k = 0; k < 60 && !/#\/monitor\/\d+/.test(page.url()); k++) await page.waitForTimeout(3000);
    const mm = /#\/monitor\/(\d+)(?:\/(\d+))?/.exec(page.url()); if (!mm) throw new Error(`no monitor URL after Start: ${page.url().replace(APP, '')} :: ${(await body()).slice(0, 300)}`);
    evidence.session = mm[1]; evidence.run = mm[2] || null;
    await page.waitForTimeout(45000); const t = await body(); const big = /exceed the size limit|10000 characters|Failed to resolve references/i.test(t);
    evidence.monitorText = t.replace(/\s+/g, ' ').slice(0, 500);
    return { rag: big ? 'FAIL' : 'PASS', detail: `session=${mm[1]} run=${mm[2]}; size-limit error shown: ${big}; ${evidence.monitorText.slice(0, 160)}` };
  });
  else await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
} catch (e) { note(`crashed ${e.message.slice(0, 200)}`); res.crash = e.message.slice(0, 300); }
res.evidence = evidence; res.bodies = bodies; res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
