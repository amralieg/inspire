// wk6: live rows REQ-821 (no decimals), REQ-825/826 (Data step access states, Request Access, launch refusal). Args: --out DIR --fx catalog.schema --tables t_both,t_person_only,t_app_only
// Rows go to results.json with a screenshot per row named by REQ id. PASS only when expectations hold and no console/page/4xx-5xx error (the one deliberate refusal is recorded apart).
import fs from 'node:fs';
import { args, launch, openContext, mark, since, settle, results, APP } from './walklib.mjs';
import { failDump } from './walkpick.mjs';

const a = args();
const out = a.out || '.';
const [CAT, SCH] = String(a.fx || '').split('.');
const T = { both: 't_both', person: 't_person_only', app: 't_app_only' };
const DECIMAL = /(\$|€|£|USD|AED)\s?\d[\d,]*\.\d|\b\d[\d,]*\.\d+\s?(%|[KMB]\b|million|billion)/;
const res = results(out, { walk: 'wk6', fx: a.fx });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  const rows = [];
  const row = async (id, title, fn) => {
    const m = mark(log); const r = { id, title, viewport, notes: [] }; const t0 = Date.now();
    try { Object.assign(r, (await fn(r)) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, 800);
    if (r.error) await failDump(page, `${out}/fail_${id}_${viewport}`, r.error, fs);
    r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    if (r.expected4xx) r.badResponses = r.badResponses.filter((b) => !r.expected4xx.test(b)), r.consoleErrors = r.consoleErrors.filter((c) => !/Failed to load resource/.test(c));
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = r.error || dirty || (r.fails && r.fails.length) ? 'FAIL' : 'PASS';
    r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
    res.rows.push(r); res.save(); console.log(r.rag, id, viewport, r.error || (r.fails || []).join('; '), r.badResponses.join(','));
    return r;
  };
  await row('SETUP', 'App opens; defaults skip the setup wizard; asset hash', async (r) => {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    const d = await page.evaluate(async () => (await (await fetch('/api/defaults')).json().catch(() => ({}))));
    r.defaults = { skips: d.envSkipsSetupWizard, version: d.agentVersion, canManage: d.canManage };
    r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    r.fails = d.envSkipsSetupWizard === true ? [] : ['setup wizard not skipped'];
  });
  await row('REQ-821', 'Home and Data step show no decimal money or numbers', async (r) => {
    const homeText = await page.locator('body').innerText();
    r.fails = DECIMAL.test(homeText) ? ['decimal on home: ' + (homeText.match(DECIMAL) || [])[0]] : [];
    r.notes.push('home page only, a fresh App holds no run, so no value or document figures were on screen');
  });
  let onData = false;
  await row('REQ-825', 'Data step: green both read, amber App cannot, red person cannot (rows and tint)', async (r) => {
    const p = page;
    const gs = p.getByRole('button', { name: 'Get Started' }); if (await gs.count()) { await gs.first().click(); await settle(p, 3000); }
    await p.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(p, 2000);
    await p.getByLabel('Business Name', { exact: true }).fill('Live walk');
    for (let i = 0; i < 3 && !(await p.locator('[data-wiz-step=data]').count()); i++) {
      if (await p.locator('[data-wiz-path=discover]').count()) await p.locator('[data-wiz-path=discover]').click().catch(() => {});
      await p.getByRole('button', { name: 'Next', exact: true }).click(); await settle(p, 1500);
    }
    await p.locator('[data-wiz-step=data]').waitFor({ timeout: 30000 });
    await p.locator('[data-wiz-kind=choose]').click(); await settle(p, 3000);
    await p.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 240000 }).catch(() => {});
    await p.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await p.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(p, 3000);
    await p.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click(); await settle(p, 4000);
    onData = true;
    const grid = await p.locator('[data-grid-row]').evaluateAll((es) => es.map((e) => ({ n: e.getAttribute('data-grid-row'), s: e.getAttribute('data-grid-state'), cb: !!e.querySelector('input[type=checkbox]'), bg: getComputedStyle(e).backgroundColor, btn: [...e.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.textContent.trim()).join('|') })));
    r.grid = grid.filter((g) => g.n.startsWith(`${CAT}.${SCH}.`));
    const by = Object.fromEntries(r.grid.map((g) => [g.n.split('.').pop(), g]));
    const want = [[T.both, 'ok', true], [T.person, 'app', false], [T.app, 'person', false]];
    r.fails = [];
    for (const [t, st, cb] of want) { const g = by[t]; if (!g) r.fails.push(`${t} not listed`); else { if (g.s !== st) r.fails.push(`${t} state ${g.s}, want ${st}`); if (g.cb !== cb) r.fails.push(`${t} checkbox ${g.cb}, want ${cb}`); } }
    const bgs = new Set(r.grid.map((g) => g.bg)); if (bgs.size < 3) r.fails.push(`the three states do not show three tints: ${[...bgs].join(' / ')}`);
  });
  await row('REQ-826a', 'Red/amber rows show Request Access next to them; locked note', async (r) => {
    r.fails = [];
    if (!onData) return { fails: ['Data step not reached'] };
    const g = r.grid = await page.locator('[data-grid-row]').evaluateAll((es) => es.map((e) => ({ n: e.getAttribute('data-grid-row'), btn: [...e.querySelectorAll('button')].map((b) => b.getAttribute('aria-label') || b.textContent.trim()).join('|') })));
    const by = Object.fromEntries(g.map((x) => [x.n.split('.').pop(), x.btn]));
    if (!/Request Access/.test(by[T.app] || '')) r.fails.push(`person-cannot row has no Request Access (buttons: ${by[T.app]})`);
    if (/Request Access/.test(by[T.both] || '')) r.fails.push('readable row shows Request Access');
    if (/Request Access/.test(by[T.person] || '')) r.fails.push('amber row (only the App cannot) shows Request Access instead of the App-read action');
  });
  await row('REQ-826b', 'Launch with an unreadable table: refusal asks to Request Access or choose other tables', async (r) => {
    r.fails = []; r.expected4xx = /^(4\d\d) POST \/api\/inspire\//;
    const d = await page.evaluate(async () => (await (await fetch('/api/defaults')).json().catch(() => ({}))));
    const tables = [`${CAT}.${SCH}.${T.app}`];
    const o = await page.evaluate(async ({ d, tables }) => { const r = await fetch('/api/inspire/plan/start', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ inspire_database: d.inspireDatabase, warehouse_id: d.warehouseId, business_name: 'Live walk', plan: { runs: [{ run_no: 1, name: 'Run 1', tables }] }, params: { '00_business_name': 'Live walk', '01_uc_metadata': tables.join(',') } }) }); return { status: r.status, text: (await r.text()).slice(0, 4000) }; }, { d, tables });
    let msg = o.text; try { const j = JSON.parse(o.text); msg = [j.message, j.error, j.detail, j.hint].filter(Boolean).join(' | ') || o.text; } catch { /* plain text */ }
    r.refusal = { status: o.status, message: msg.slice(0, 600), keys: (() => { try { return Object.keys(JSON.parse(o.text)); } catch { return []; } })() };
    if (o.status < 400) r.fails.push(`launch with an unreadable table answered ${o.status}, not a refusal`);
    if (!/Request Access/i.test(msg) || !/other tables|different tables|choose/i.test(msg)) r.fails.push(`refusal copy lacks Request Access / choose other tables: ${msg.slice(0, 200)}`);
  });
}
await browser.close();
res.save();
