// REQ-593 App side: Build wizard of a NOT-BUILT use case up to (never pressing) the Build button; captures every /api/inspire/implement/preflight call and checks.app_access.
// Journey: Home > Get Started > Open run > 04 Build > pick a use case under "Not built" > Start Use Case MVP with Genie > Next steps. Read only.
// Args: --name c47c_run1 --uc "Trace Revenue Swings to Drivers" --vp desktop,phone
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';
const a = args(); const out = a.out; const NAME = a.name || 'c47c_run1'; const UC = a.uc || 'Trace Revenue Swings to Drivers';
const res = results(out, { walk: 'cujc_ledgerval_pf', run: NAME, uc: UC });
const browser = await launch();
const vps = !a.vp || a.vp === 'all' ? Object.keys(VIEWPORTS) : a.vp.split(',');
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const scrub = (s) => String(s).replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<email>');
const FORBIDDEN = /(Build|Rebuild|Request|Grant|Generate|Save|Accept|Send|Uninstall|Delete)/i;
const safeClick = async (loc) => { const n = (await loc.innerText().catch(() => '')).trim() || (await loc.getAttribute('aria-label').catch(() => '')) || ''; if (FORBIDDEN.test(n) && !/Start Use Case MVP/.test(n)) throw new Error(`refused to press "${n}"`); await loc.click(); };
const dialogText = (page) => page.locator('[role=dialog]').last().innerText().catch(() => '');
const buttons = (page) => page.evaluate(() => [...document.querySelectorAll('[role=dialog] button, [role=dialog] a')].filter((e) => e.offsetParent).map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60)).filter(Boolean));
async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const n0 = ctx.net.length; const w0 = ctx.writes.length; const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 800); r.shot = `shots/${id}_${viewport}_${theme}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m)); r.network = ctx.net.slice(n0).map((x) => x.line); r.nonGetCalls = ctx.writes.slice(w0);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS'); if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save(); note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}
for (const viewport of vps) for (const theme of THEMES) {
  const ctx = await openContext(browser, { viewport, theme }); ctx.net = []; ctx.writes = []; const { page } = ctx; const tag = `${viewport}_${theme}`;
  page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/') && !['GET', 'OPTIONS', 'HEAD'].includes(r.method())) ctx.writes.push(`${r.method()} ${u.pathname}`); });
  page.on('response', async (r) => {
    const u = new URL(r.url()); if (!/\/api\/inspire\/implement\/preflight/.test(u.pathname) || r.request().method() === 'OPTIONS') return;
    const txt = scrub(await r.text().catch(() => '')); ctx.net.push({ line: `${r.status()} ${r.request().method()} ${u.pathname}`, status: r.status(), body: txt });
    appendFileSync(`${out}/preflight_${tag}.txt`, `${r.status()} ${r.request().method()} ${u.pathname}\n${txt.slice(0, 9000)}\n\n`);
  });
  try {
    await row(ctx, 'P593_reach', 'Home > Get Started > open run > Build tab', async () => {
      await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
      await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
      const sm = page.getByRole('button', { name: /^Show \d+ more run/ }); const open = page.getByRole('button', { name: `Open run ${NAME}` });
      await open.or(sm).first().waitFor({ timeout: 240000 }); if (!(await open.count())) { await sm.click(); await settle(page, 1500); }
      await open.first().click({ timeout: 10000 });
      await page.getByRole('checkbox', { name: /^Select (?!all)/ }).first().waitFor({ state: 'attached', timeout: 180000 });
      await page.getByRole('button', { name: /^04\b/ }).click(); await settle(page, 4000);
      return { detail: 'on Build tab' };
    });
    await row(ctx, 'P593_wizard', `Start Use Case MVP with Genie for "${UC}", step with Next only, stop before any Build button`, async () => {
      await page.locator('section[aria-label^="Not built"] button').first().waitFor({ timeout: 150000 }); await settle(page, 1500);
      const cand = page.locator('section[aria-label^="Not built"] button').filter({ hasText: UC });      writeFileSync(`${out}/cands_${tag}.txt`, JSON.stringify(await cand.evaluateAll((l) => l.map((e) => ({ t: (e.getAttribute('aria-label') || e.innerText || '').slice(0, 80), vis: !!e.offsetParent, dis: e.disabled })))));
      const all = page.locator('section[aria-label^="Not built"] button');
      writeFileSync(`${out}/notbuilt_${tag}.txt`, JSON.stringify(await all.evaluateAll((l) => l.map((e) => (e.innerText || '').split('\n')[0]))));
      const vis = (await cand.count()) ? cand.filter({ visible: true }).first() : all.last(); // the named use case may be built by now: any not-built one shows the same preflight
      await vis.click({ timeout: 8000 });
      await settle(page, 2500);
      writeFileSync(`${out}/card_${tag}.txt`, scrub((await page.locator('body').innerText()).slice(0, 5000)));
      await safeClick(page.getByRole('button', { name: 'Start Use Case MVP with Genie' }).first());
      await page.getByRole('dialog').first().waitFor({ timeout: 60000 });
      const seen = [];
      for (let s = 0; s < 8; s++) {
        await page.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
        await page.getByText(/Counting the rows|Checking access/).first().waitFor({ state: 'detached', timeout: 90000 }).catch(() => {});
        await settle(page, 2500);
        const txt = scrub(await dialogText(page)); seen.push((txt.split('\n').find((l) => /^Step \d/.test(l)) || `s${s}`));
        writeFileSync(`${out}/wiz_step${s}_${tag}.txt`, txt.slice(0, 6000));
        const btns = await buttons(page); const buildBtn = btns.filter((b) => /Build it Now|Build with these choices|^Build\b/i.test(b));
        if (buildBtn.length || await page.locator('[data-source-refused], [data-permission-dialog]').count()) { seen.push(`stop: buildButtons=${JSON.stringify(buildBtn)} refused=${await page.locator('[data-source-refused]').count()}`); writeFileSync(`${out}/wiz_final_${tag}.txt`, txt.slice(0, 8000) + '\n---BUTTONS\n' + btns.join('\n')); break; }
        const next = page.getByRole('dialog').getByRole('button', { name: /^(Next|Continue)/ }).first();
        if (!(await next.count()) || (await next.isDisabled())) { seen.push('stop: no Next'); writeFileSync(`${out}/wiz_final_${tag}.txt`, txt.slice(0, 8000) + '\n---BUTTONS\n' + btns.join('\n')); break; }
        await safeClick(next);
      }
      const pf = ctx.net.filter((x) => x.status === 200); let appAccess = null; let gotChecks = null;
      for (const x of pf) { try { const j = JSON.parse(x.body); if (j.checks) { gotChecks = Object.keys(j.checks); appAccess = j.checks.app_access ?? appAccess; } } catch { /* not json */ } }
      return { detail: `steps=${seen.join(' > ')}`, facts: { preflightCalls: ctx.net.map((x) => x.line), checkKeys: gotChecks, app_access: appAccess }, rag: appAccess ? 'PASS' : 'AMBER', cause: appAccess ? undefined : 'no checks.app_access in any preflight reply (see preflight_*.txt)' };
    });
  } catch (e) { note(`cell ${tag} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save(); await browser.close(); process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
