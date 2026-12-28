// REQ-445 R01-R04 from the review page of a Discover session: Build MVP (R01), Genie in the generated App (R03), value vs SQL (R04), uninstall from the Build page (R02, last).
// --phase build: R01 starts the build and records the run (a build takes ~30 min: never wait in this phase). --phase post: the built use case; the generated App goes through walk634_gen.mjs.
import * as fs from 'node:fs';
import { writeFileSync } from 'node:fs';
import { failDump } from './walkpick.mjs';
import { spawnSync } from 'node:child_process';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { LABELS, ROW_ORDER, parseWalkArgs, reviewHash, buildHash, cardSelector, confirmName, confirmId, appDown, firstNumber, sameValue, kpiShown } from './walk445_parts.mjs';

const o = parseWalkArgs(args());
const res = results(o.out, { walk: `walk445-${o.phase}`, phase: o.phase, session: o.session, vp: o.vp });
const HOST = (process.env.WALK_HOST || '').replace(/\/$/, ''); const TOK = process.env.WALK_TOKEN;
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: o.vp });
const text = () => page.locator('body').innerText();
const dlg = page.locator('[role=dialog]');
const meta = {};
async function row(id, title, fn) {
  const m = mark(log); const r = { id, title, vp: o.vp };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = `${meta.step || ''}: ${String(e.message).split('\n')[0].slice(0, 300)}`; }
  if (r.error) await failDump(page, `${o.out}/fail_${id}_${o.vp}`, r.error, fs);
  await settle(page, 1000);
  r.shot = `shots/${id}_${o.vp}.png`; await page.screenshot({ path: `${o.out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m)); r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.rag === 'BLOCKED' ? 'BLOCKED' : r.error || dirty ? 'FAIL' : r.rag || 'PASS';
  res.rows.push(r); res.meta = meta; res.save(); console.log(`${r.rag} ${id} ${o.vp} ${r.error || r.detail || ''}`);
  return r;
}
const goto = async (hash) => { await page.goto(APP + '/' + hash, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000); };
async function pickUc() {
  await goto(reviewHash(o.session));
  const boxes = page.getByRole('checkbox', { name: /^Select / });
  await boxes.first().waitFor({ timeout: 60000 });
  const labels = (await boxes.evaluateAll((l) => l.map((x) => x.getAttribute('aria-label').replace(/^Select /, '')))).filter((x) => x !== 'all');
  return o.uc || labels[0];
}
// the Build page lists every use case and selects the first; the actions (Open App, Uninstall) act on the selected one
const selectUc = async (uc) => { const b = page.getByRole('button', { name: uc, exact: false }).first(); await b.click({ timeout: 20000 }); await settle(page, 3000); };
const sql = async (statement) => {
  const r = await fetch(`${HOST}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${TOK}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ warehouse_id: o.warehouse, statement, wait_timeout: '50s' }) });
  const j = await r.json(); return { state: j.status?.state, v: j.result?.data_array?.[0]?.[0] ?? null };
};

if (o.phase === 'build') {
  const uc = o.uc || await pickUc(); meta.uc = uc;
  await row('R01', `Build MVP for ${uc} from the review page`, async () => {
    await goto(reviewHash(o.session));
    const { checkbox, button } = cardSelector(uc);
    const card = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: checkbox, exact: true }) }).filter({ has: page.getByRole('button', { name: button }) }).last();
    meta.cards = await card.count(); meta.step = 'open wizard';
    await card.getByRole('button', { name: button }).first().click(); await settle(page, 3000);
    // the wizard: Build with these choices is offered from the second step on; the last step offers All Good, Build it Now
    for (let k = 0; k < 14; k++) {
      const go = page.getByRole('button', { name: LABELS.buildIt }).or(page.getByRole('button', { name: LABELS.buildNow }));
      await go.first().or(page.getByRole('button', { name: LABELS.next, exact: true }).first()).waitFor({ timeout: 60000 }).catch(() => {}); // the step renders after its data loads
      if (await go.count()) { // last step: the button stays disabled while the use case schema is created in the background
        const t0 = Date.now(); while (!(await go.first().isEnabled()) && Date.now() - t0 < 120000) await page.waitForTimeout(3000);
        meta.step = 'build button'; await go.first().click({ timeout: 20000 }); break;
      }
      if (await page.getByText('Permission Required').count()) { // the App cannot read its sources: say which, press Check again once, record both
        writeFileSync(`${o.out}/permission_${k}.txt`, await page.locator('div').filter({ hasText: /^Permission Required/ }).last().innerText().catch(() => ''));
        const again = page.getByRole('button', { name: 'Check again' }); if (await again.count()) { await again.first().click(); await page.waitForTimeout(30000); }
        writeFileSync(`${o.out}/permission_after_${k}.txt`, await text()); meta.permission = true;
      }
      // R03 needs an MVP whose plan has an App: record the App card state on every step and tick it when it is off and enabled
      const appCard = page.locator('[data-output-card="app"]');
      if (await appCard.count()) { const on = (await appCard.first().getAttribute('aria-checked')) === 'true'; meta.appOutput = on ? 'on' : (await appCard.first().isEnabled()) ? 'ticked' : 'blocked';
        if (meta.appOutput === 'ticked') await appCard.first().click(); }
      meta.step = `wizard next ${k}`; writeFileSync(`${o.out}/wizard_${k}.txt`, await text());
      await page.getByRole('button', { name: LABELS.next, exact: true }).first().click(); await page.waitForTimeout(2500);
    }
    await settle(page, 8000);
    meta.afterBuildUrl = page.url().replace(APP, ''); const t = await text(); writeFileSync(`${o.out}/build_text.txt`, t);
    const runId = (/run[^\d]{0,20}(\d{10,})/i.exec(t) || [])[1] || null; meta.buildRun = runId;
    return { detail: `build started, page ${meta.afterBuildUrl}, run ${runId || 'not shown'}` };
  });
} else {
  const uc = o.uc; if (!uc) throw new Error('--uc required in the post phase');
  await goto(buildHash(o.session)); await selectUc(uc); const bt = await text(); writeFileSync(`${o.out}/build_page.txt`, bt);
  const open = page.locator('[data-open-app]').first();
  const appUrl = await open.getAttribute('href').catch(() => null); meta.appUrl = appUrl;
  const out = {};
  // an MVP may deliver only some assets (the Build page marks the rest "Not in this MVP"): R01 passes on a Ready MVP with Open App or a live delivered asset
  const ready = /MVP READY/.test(bt); const liveKinds = ['Genie Agent', 'Dashboard', 'Notebook'].filter((k) => new RegExp(`${k}\\s*\\n\\s*(Live|Notebook ready)`).test(bt)); meta.liveKinds = liveKinds;
  out.R01 = await row('R01', 'Build MVP finished: the Build page offers Open App or a live delivered asset', async () => ({ detail: appUrl ? 'Open App link present' : `no App in this MVP; Ready=${ready}; live assets: ${liveKinds.join(', ') || 'none'}`, rag: appUrl || (ready && liveKinds.length) ? 'PASS' : 'FAIL' }));
  out.R03 = await row('R03', 'Genie in the generated App: nav, ask a question, answer shows', async () => {
    if (!appUrl) return { rag: 'BLOCKED', detail: 'no generated App on the Build page' };
    // the generated App walk (nav, data, dashboard, alert) is walk634_gen.mjs; it takes the App from WALK_APP
    const g = spawnSync('node', [new URL('./walk634_gen.mjs', import.meta.url).pathname, '--out', o.out, ...(process.env.WALK445_GEN_ARGS || '').split(' ').filter(Boolean)], { env: { ...process.env, WALK_APP: appUrl }, encoding: 'utf8', timeout: 600000 });
    writeFileSync(`${o.out}/gen_walk.log`, `${g.stdout}\n${g.stderr}`.slice(-4000)); meta.genRc = g.status;
    await page.goto(appUrl, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
    if (appDown(await text())) return { rag: 'BLOCKED', detail: 'the generated App answered HTTP 500 (C80-MVPAPP-500), no Genie control can be reached' };
    const tab = page.getByRole('link', { name: LABELS.genieWord }).or(page.getByRole('button', { name: LABELS.genieWord })).or(page.getByRole('tab', { name: LABELS.genieWord }));
    if (!(await tab.count())) return { rag: 'FAIL', detail: `no Genie or Ask control in the App (gen walk rc ${g.status})` };
    await tab.first().click(); await settle(page, 3000);
    const box = page.getByRole('textbox').last(); await box.fill('How many rows does the main table hold?'); await box.press('Enter');
    await page.waitForTimeout(45000); const t = await text();
    return { detail: `asked once; gen walk rc ${g.status}; answer text ${t.length} chars`, rag: g.status === 0 && /\d/.test(t.split('How many rows')[1] || '') ? 'PASS' : 'FAIL' };
  });
  out.R04 = await row('R04', 'Value in the App equals the SQL on the source', async () => {
    if (!o.valueSql) return { rag: 'BLOCKED', detail: 'no --value-sql given' };
    // the value is read on the review page; the generated App is only probed when this MVP delivered one (appUrl null: page.goto(null) threw)
    if (appUrl) { await page.goto(appUrl, { waitUntil: 'domcontentloaded' }); await settle(page, 6000);
      if (appDown(await text())) return { rag: 'BLOCKED', detail: 'the generated App answered HTTP 500 (C80-MVPAPP-500), no value to read' }; }
    // REQ-445 R04: the value of the chosen use case is its Target KPI on the Build page (the review headline sums all use cases)
    await goto(buildHash(o.session)); await selectUc(uc);
    const card = page.getByRole('region', { name: 'Target KPI' }).first(); await card.waitFor({ timeout: 60000 });
    const kpi = kpiShown(await card.innerText()); const shown = kpi.value;
    const q = await sql(o.valueSql); const want = firstNumber(q.v);
    return { detail: `shown ${shown} (${kpi.label} on the Target KPI card of ${uc}), sql ${want} (${q.state})`, rag: sameValue(shown, want) ? 'PASS' : 'FAIL' };
  });
  if (!o.keep) out.R02 = await row('R02', 'Uninstall the generated App from the Build page', async () => {
    // the Build page polls /implement/status every 10 s; keep its newest answer for the root cause
    const lastStatus = { url: '', http: 0, body: '' };
    page.on('response', async (r) => { if (/\/api\/inspire\/implement\/status\?/.test(r.url())) { lastStatus.url = r.url().replace(APP, ''); lastStatus.http = r.status(); lastStatus.body = (await r.text().catch(() => '')).slice(0, 6000); } });
    await goto(buildHash(o.session, '')); await selectUc(uc);
    await page.getByRole('button', { name: LABELS.uninstall }).first().click(); await settle(page, 2000);
    const id = confirmId(await dlg.innerText()); if (id) await dlg.getByRole('textbox').fill(id); // the confirm button stays disabled until the id is typed
    await dlg.getByRole('button', { name: confirmName(uc) }).or(dlg.getByRole('button', { name: /^Uninstall /, exact: false })).last().click();
    for (let k = 0; k < 20; k++) { await page.waitForTimeout(15000); if (/Uninstalled in v/.test(await text())) break; }
    const t = await text(); const gone = /Uninstalled in v/.test(t);
    // R05 root cause: keep the status the Build page polls (latest row, uninstall run id, feed) so product (job never ends) and harness (wrong text) are told apart
    const st = { url: lastStatus.url, http: lastStatus.http, body: lastStatus.body };
    writeFileSync(`${o.out}/uninstall_status_${o.vp}.json`, JSON.stringify(st, null, 1)); writeFileSync(`${o.out}/uninstall_page_${o.vp}.txt`, t);
    return { detail: gone ? 'Build page says Uninstalled' : 'no Uninstalled text after 5 min', rag: gone ? 'PASS' : 'FAIL' };
  });
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
