// C47-CUJ-C02: Build MVP wizard (standard path) from Home to the refusal step. Never presses Build (a refused build never starts; none is ever pressed on a foreign run).
// Journey: Home > Get Started > Open run > Review > use case row "Build MVP" > steps How, What, Look, Build > failure email CLEARED and asserted empty (rule 7) > close.
// Args: --out dir --session <id> --name <run name> --row <n, default 4> --matrix 0|1 (default 1: 3 viewports x light/dark)
import { appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args(); const out = a.out;
const NAME = a.name || 'C47 bakery walk';
const ROW = Number(a.row || 4);
const res = results(out, { walk: 'cujc_wizard', session: a.session || null, run: NAME, row: ROW });
const browser = await launch();
const CELLS = a.matrix === '0' ? [['desktop', 'light']] : Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t]));
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const body = (page) => page.locator('body').innerText();
const dlg = (page) => page.getByRole('dialog').filter({ hasText: 'START USE CASE MVP' }).last();
// The refused build opens a Permission Required modal over the wizard (F02): it is recorded, then closed so the walk can go on.
let perms = 0;
const closePerm = async (page) => {
  const m = page.getByRole('dialog').filter({ hasText: 'Permission Required' }).last();
  if (!(await m.isVisible().catch(() => false))) return false;
  perms++; await m.getByRole('button', { name: /^Close/ }).first().click(); await page.waitForTimeout(600); return true;
};

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const nextStep = async (page) => {
  const n = dlg(page).getByRole('button', { name: /^Next/ }).first();
  for (let k = 0; k < 40 && (await n.isDisabled()); k++) await page.waitForTimeout(3000);
  await n.click(); await settle(page, 2500);
  await page.waitForTimeout(3000); await closePerm(page);
  await page.getByText(/Counting the rows/).waitFor({ state: 'detached', timeout: 60000 }).catch(() => {});
};

for (const [viewport, theme] of CELLS) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  const { page } = ctx; let blocked = false;
  try {
    await row(ctx, 'C02_01_open', 'Home > Get Started > Open run > Review list', async () => {
      await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
      await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
      const sm = page.getByRole('button', { name: /^Show \d+ more run/ });
      const open = page.getByRole('button', { name: `Open run ${NAME}` });
      await open.or(sm).first().waitFor({ timeout: 240000 });
      if (!(await open.count())) { await sm.click(); await settle(page, 1500); }
      await open.first().click({ timeout: 10000 });
      await page.locator('[data-use-case-row]').first().waitFor({ timeout: 180000 });
    });
    await row(ctx, 'C02_02_wizard', 'Row: Build MVP opens the wizard, loads without a stall (F01)', async () => {
      await page.locator('[data-use-case-row]').nth(ROW).getByRole('button', { name: /(Re)?Build MVP/ }).click();
      let stalls = 0;
      for (let k = 0; k < 4; k++) {
        await page.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
        const t = page.locator('[data-wizard-load-error] button'); if (!(await t.count())) break;
        stalls++; await t.click(); await page.waitForTimeout(2000);
      }
      await dlg(page).getByRole('button', { name: /^Next/ }).first().waitFor({ timeout: 60000 });
      return { detail: `load stalls (Try again needed)=${stalls}`, rag: stalls ? 'AMBER' : 'PASS', cause: stalls ? 'F01: "did not load in time" until Try again' : undefined };
    });
    await row(ctx, 'C02_03_how', 'Step 1 How to build: Recommended / Advanced choices', async () => {
      const t = await dlg(page).innerText(); appendFileSync(`${out}/step1_${viewport}_${theme}.txt`, t);
      if (!/Recommended/.test(t) || !/Advanced MVP build settings/.test(t)) throw new Error('How-to-build choices missing');
    });
    await row(ctx, 'C02_04_what', 'Step 2 What to deliver: App always, Dashboard and Alert cards toggle', async () => {
      await nextStep(page);
      const t = await dlg(page).innerText(); appendFileSync(`${out}/step2_${viewport}_${theme}.txt`, t);
      const st = () => dlg(page).locator('[data-output-card]').evaluateAll((l) => l.map((e) => `${e.dataset.outputCard}:${e.getAttribute('aria-pressed') ?? e.getAttribute('aria-checked') ?? '?'}`));
      const before = (await st()).join(' ');
      for (const k of ['dashboard', 'alert']) await dlg(page).locator(`[data-output-card=${k}]`).click();
      await settle(page, 600);
      const state = await st(); const t2 = await dlg(page).innerText();
      const listErr = /could not list the Dashboards/.test(t2);
      appendFileSync(`${out}/step2_on_${viewport}_${theme}.txt`, t2);
      for (const k of ['alert', 'dashboard']) await dlg(page).locator(`[data-output-card=${k}]`).click(); // back to the starting choice: an Alert without an email keeps Next disabled
      await settle(page, 600);
      if (!/App with Genie/.test(t)) throw new Error('App with Genie card missing');
      return { detail: `permission modal opened so far=${perms}; cards before ${before}, toggled ${state.join(' ')}; sourcesRefusal=${/cannot read its sources/.test(t)}; dashboardListError=${listErr}`, rag: listErr ? 'AMBER' : 'PASS', cause: listErr ? 'Dashboard card shows "could not list the Dashboards it built: Databricks had a problem on its side" (see step2_on txt, network in row)' : undefined };
    });
    await row(ctx, 'C02_05_look', 'Step 3 Look: where the App goes (App name, storage, access)', async () => {
      await nextStep(page);
      const t = await dlg(page).innerText(); appendFileSync(`${out}/step3_${viewport}_${theme}.txt`, t);
      if (!/Where does the App/.test(t)) throw new Error('Look step did not show "Where does the App ... go"');
    });
    await row(ctx, 'C02_06_build', 'Step 4 Build: summary, vibes box, Build or refusal', async () => {
      await nextStep(page);
      const t = await dlg(page).innerText(); appendFileSync(`${out}/step4_${viewport}_${theme}.txt`, t);
      blocked = /cannot read its sources yet/.test(t);
      const vibes = await dlg(page).locator('textarea').count();
      const building = await dlg(page).getByRole('button', { name: /^(Start )?Build/ }).count();
      return { detail: `vibes box=${vibes} build button=${building} refused=${blocked}`, rag: !vibes ? 'FAIL' : blocked ? 'AMBER' : 'PASS', blocked: blocked ? 'F02' : undefined, cause: !vibes ? 'vibes textarea missing' : blocked ? 'BLOCKED-F02: App cannot read sources (READ METADATA grant missing); Build correctly refused, not pressed' : undefined };
    });
    await row(ctx, 'C02_07_failure_email', 'Rule 7: Change failure emails, field CLEARED and asserted empty', async () => {
      await closePerm(page);
      await dlg(page).getByRole('button', { name: 'Change failure emails' }).click(); await settle(page, 1200);
      const inputs = dlg(page).locator('input[type=email], input[type=text], input:not([type]), textarea').filter({ hasNot: page.locator('[type=hidden]') });
      const fields = []; const n = await inputs.count();
      for (let i = 0; i < n; i++) {
        const el = inputs.nth(i); if (!(await el.isVisible())) continue;
        const label = `${await el.getAttribute('aria-label') || ''} ${await el.getAttribute('placeholder') || ''}`;
        if (/email|recipient|notify/i.test(label) || n === 1) { await el.fill(''); fields.push({ i, label: label.trim().slice(0, 60), value: await el.inputValue() }); }
      }
      const chips = await dlg(page).getByRole('button', { name: /^Remove /i }).count();
      appendFileSync(`${out}/email_${viewport}_${theme}.txt`, `${await dlg(page).innerText()}\n${JSON.stringify(fields)}\nremove buttons=${chips}`);
      if (!fields.length) throw new Error(`no failure-email field found (dialog text saved, remove buttons=${chips})`);
      if (fields.some((f) => f.value !== '') || chips) throw new Error(`failure email not empty: ${JSON.stringify(fields)} chips=${chips}`);
      return { detail: `failure-email fields cleared and empty: ${JSON.stringify(fields)}` };
    });
    await row(ctx, 'C02_08_close', 'Close the wizard without building (no job, nothing created)', async () => {
      await closePerm(page); await page.keyboard.press('Escape'); await settle(page, 800);
      let left = await page.getByRole('dialog').count();
      if (left) { await page.getByRole('button', { name: /^(Close|Cancel)$/ }).first().click().catch(() => {}); await settle(page, 1000); left = await page.getByRole('dialog').count(); }
      return { detail: `dialogs left=${left}`, rag: left ? 'FAIL' : 'PASS', cause: left ? 'wizard did not close' : undefined };
    });
  } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
