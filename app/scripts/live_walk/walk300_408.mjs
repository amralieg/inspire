// walk300_408 (REQ-300 REQ-408 Request access half): revoke the App SP after the picker lists the tables, tick two of three tables, read the Permission Required dialog.
// Usage: --tables cat.schema.t1,cat.schema.t2 (tables the walk identity cannot read). The expected 403 on /api/run/check is not counted as a bad response.
// Hook mode (ISS-C85-02, access lost after the picker loaded): add --revoke-app-sp <App SP client id> --warehouse <sql warehouse id>. The tables are then readable by both identities,
// the walk SP must own the fixture catalog. After the picker shows each table pickable, the hook revokes SELECT from the App SP by SQL (REVOKE, then SHOW GRANTS as proof) and only then ticks the table.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const TABLES = String(a.tables || '').split(',').filter(Boolean);
const [CAT, SCH] = TABLES[0].split('.');
const REVOKE_SP = a['revoke-app-sp'] || ''; const WAREHOUSE = a.warehouse || '';
const res = results(out, { walk: 'walk300_408', tables: TABLES, hook: !!REVOKE_SP });
// SQL as the walk identity (WALK_TOKEN, WALK_HOST from the job); returns { state, rows, error }.
async function sql(statement) {
  const host = (process.env.WALK_HOST || '').replace(/\/$/, '');
  const r = await fetch(`${host}/api/2.0/sql/statements`, { method: 'POST', headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ warehouse_id: WAREHOUSE, statement, wait_timeout: '50s' }) });
  const j = await r.json().catch(() => ({}));
  return { state: j.status?.state || `http ${r.status}`, rows: j.result?.data_array || [], error: (j.status?.error?.message || j.message || '').slice(0, 300) };
}
// Restore the access the installer gave the App SP, so each viewport starts with a pickable table.
// The installer grants the App SP SELECT, USE SCHEMA and READ VOLUME on the whole catalog; table and schema REVOKEs do not remove an inherited catalog grant (v199r3 run 251199176927711: SHOW GRANTS still listed them, dialog never opened).
// The walk identity does not hold MANAGE on the catalog, so its catalog REVOKE/GRANT fails with PERMISSION_DENIED (v199r4 run 657886542751519): a workspace admin must REVOKE these catalog privileges from the App SP before the walk and regrant after; revokeProven stays false otherwise.
const CAT_PRIVS = 'SELECT, USE SCHEMA, READ VOLUME';
async function regrant() { const r = await sql(`GRANT ${CAT_PRIVS} ON CATALOG ${CAT} TO \`${REVOKE_SP}\``); const s = await sql(`GRANT USE SCHEMA, SELECT ON SCHEMA ${CAT}.${SCH} TO \`${REVOKE_SP}\``); return `${r.state} ${r.error} ${s.state} ${s.error}`.trim(); }
async function revokeHook(facts) {
  const sch = `${CAT}.${SCH}`;
  const q = '`' + REVOKE_SP + '`';
  const steps = [...TABLES.map((t) => `REVOKE ALL PRIVILEGES ON TABLE ${t} FROM ${q}`),
    `REVOKE SELECT ON SCHEMA ${sch} FROM ${q}`, `REVOKE ${CAT_PRIVS} ON CATALOG ${CAT} FROM ${q}`];
  facts.revoke = [];
  for (const st of steps) { const r = await sql(st); facts.revoke.push(`${r.state} ${st}${r.error ? ' :: ' + r.error : ''}`); }
  const shown = [];
  for (const on of [`TABLE ${TABLES[0]}`, `SCHEMA ${sch}`, `CATALOG ${CAT}`]) {
    const r = await sql(`SHOW GRANTS ON ${on}`); shown.push({ on, state: r.state, error: r.error, rows: r.rows.filter((x) => x.join(' ').includes(REVOKE_SP)) });
  }
  facts.showGrantsAppSp = shown;
  facts.revokeProven = shown.every((x) => x.state === 'SUCCEEDED' && !x.rows.some((row) => /SELECT|ALL PRIVILEGES/.test(row.join(' '))));
}

const browser = await launch();
const sleep = (p, ms) => p.waitForTimeout(ms);
const PICK = TABLES.slice(0, 2); // two of three tables: more than half of the schema
const COPY_LINE = 'Copy the text below and pass it on to your Databricks admin.';
let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: APP }).catch(() => {});
  const facts = { viewport };
  const seen = [];
  page.on('response', async (r) => { if (r.url().includes('/api/access-request') || r.url().includes('/api/run/check')) { const b = await r.text().catch(() => ''); seen.push({ method: r.request().method(), url: r.url().split('/api/')[1], status: r.status(), body: b.slice(0, 1500), req: (r.request().postData() || '').slice(0, 1500) }); } });
  facts.regrant = await regrant();
  let err = '';
  try {
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    facts.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = page.getByRole('button', { name: 'Next', exact: true });
    await next.click(); await settle(page, 2000);
    await page.locator('[data-wiz-path=discover]').click();
    await next.click(); await settle(page, 2000);
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 20000 });
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: new RegExp(`Expand .*${SCH}$`) }).click(); await settle(page, 3000);
    facts.pickableBefore = [];
    for (const t of TABLES) facts.pickableBefore.push(await page.getByRole('checkbox', { name: t, exact: true }).isEnabled({ timeout: 20000 }).catch(() => false));
    await revokeHook(facts);
    for (const t of PICK) {
      const cb = page.getByRole('checkbox', { name: t, exact: true });
      await cb.scrollIntoViewIfNeeded().catch(() => {});
      await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); await sleep(page, 500); });
    }
    const dlg = page.locator('[data-permission-dialog]');
    facts.dialogOpen = await dlg.first().waitFor({ state: 'visible', timeout: 30000 }).then(() => true, () => false);
    await settle(page, 1500);
    if (facts.dialogOpen) {
      facts.title = await page.locator('#permission-required-title').first().innerText().catch(() => '');
      // The grant SQL folds once the access check offers Request access (REQ-1454), which hides the Copied label (a hidden button is not in the role tree): let the check settle first, then open Advanced, then Copy.
      for (let i = 0; i < 30 && !seen.some((x) => x.url === 'access-request/check'); i++) await sleep(page, 500);
      await sleep(page, 1500);
      const adv = dlg.locator('[data-permission-advanced]');
      if (await adv.count()) { const open = await adv.first().evaluate((e) => e.open); if (!open) await adv.first().locator('summary').first().click(); await sleep(page, 800); }
      const text = await dlg.first().innerText();
      facts.copyLineCount = text.split(COPY_LINE).length - 1;
      facts.askAdminCount = (text.match(/Ask your admin/gi) || []).length;
      const box = dlg.locator('[data-permission-box]').first();
      facts.box = await box.evaluate((e) => { const s = getComputedStyle(e); return { overflowY: s.overflowY, maxHeight: s.maxHeight, scrollH: e.scrollHeight, clientH: e.clientHeight }; }).catch(() => null);
      await page.screenshot({ path: `${out}/shots/REQ-300_${viewport}.png` });
      await dlg.getByRole('button', { name: 'Copy', exact: true }).click();
      await sleep(page, 800);
      facts.copyDone = await dlg.getByRole('button', { name: 'Copied' }).count();
      facts.copied = (await page.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR ' + e.message))).slice(0, 1200);
      const lines = facts.copied.split('\n').filter(Boolean);
      facts.copiedLines = lines.length;
      facts.onlyGrants = lines.length > 0 && lines.every((l) => /^GRANT .*;$/.test(l));
      facts.noProse = !/Rebuild|directly|Try again|reads|A user-authorization/i.test(facts.copied);
      facts.copyIsPlainText = !/[<>]/.test(facts.copied);
    }
    // REQ-408 RfA half: the destination decides whether Request access sends. Only press it when no destination is another person (empty or the fixture owner).
    const rc = seen.filter((s) => s.url === 'run/check').pop(); facts.runCheck = rc ? `${rc.status} ${String(rc.body).slice(0, 600)}` : '';
    const check = seen.find((s) => s.url === 'access-request/check');
    facts.checkBody = check ? check.body.slice(0, 600) : '';
    let checkJson = {}; try { checkJson = JSON.parse(check?.body || '{}'); } catch {}
    facts.destinations = checkJson.destinations || [];
    facts.offered = checkJson.offered;
    const btn = dlg.locator('[data-request-access]');
    facts.requestBtn = await btn.count();
    facts.pressed = false;
    if (facts.dialogOpen && facts.requestBtn && facts.destinations.every((d) => /amr\.ali|e02e9294/.test(String(d)))) {
      const popup = context.waitForEvent('page', { timeout: 15000 }).catch(() => null);
      await btn.first().click(); facts.pressed = true;
      await dlg.locator('[data-access-request-result]').waitFor({ timeout: 30000 }).catch(() => {});
      facts.resultText = (await dlg.locator('[data-access-request-result]').first().innerText().catch(() => '')).slice(0, 400);
      const p = await popup; facts.popupUrl = p ? p.url() : ''; if (p) await p.close().catch(() => {});
    }
    const post = seen.find((s) => s.method === 'POST' && s.url === 'access-request');
    facts.postBody = post ? post.req.slice(0, 1200) : ''; facts.postResponse = post ? post.body.slice(0, 300) : '';
    facts.schemaRequest = /"type":"SCHEMA"/.test(facts.postBody) || new RegExp(`explore/data/${CAT}/${SCH}(?!/)`).test(facts.postBody + ' ' + (facts.popupUrl || ''));
    // The POST body carries GRANT statements (the links are built by the server and come back in the response), so count each table's GRANT SELECT statement.
    const tableLinks = facts.postBody.match(new RegExp(`GRANT SELECT ON TABLE \`${CAT}\`\\.\`${SCH}\`\\.\`\\w+\``, 'g')) || [];
    facts.tableUrls = tableLinks.length; facts.tableUrlsUnique = new Set(tableLinks).size;
    await page.screenshot({ path: `${out}/shots/REQ-408_${viewport}.png` });
  } catch (e) { err = String(e.message).split('\n')[0].slice(0, 300); await page.screenshot({ path: `${out}/shots/ERR_${viewport}.png` }).catch(() => {}); }
  const bad = log.badResponses.filter((b) => !/40[39] POST \/api\/run\/check/.test(b));
  const clean = !log.pageErrors.length && !bad.length && !log.consoleErrors.filter((c) => !/403/.test(c)).length;
  const verdict = {
    'REQ-300': facts.dialogOpen && facts.copyDone === 1 && facts.onlyGrants === true && facts.noProse === true && facts.copyLineCount === 1 && facts.askAdminCount === 0 && !!facts.box && /auto|scroll/.test(facts.box.overflowY),
    'REQ-408': facts.dialogOpen && facts.pressed === true && facts.tableUrls >= 1 && facts.tableUrls === facts.tableUrlsUnique, // REQ-518 decided one line per table (it superseded the REQ-408 dialog half); each table asked once
  };
  for (const [id, ok] of Object.entries(verdict)) {
    const rag = ok && clean && !err ? 'PASS' : 'FAIL'; if (rag !== 'PASS') red++;
    res.rows.push({ id: `${id}_${viewport}`, viewport, rag, error: err, facts, consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: log.badResponses });
    console.log(`${rag} ${id} ${viewport} ${err}`);
  }
  console.log('FACTS', JSON.stringify(facts));
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
