// C47-CUJ-C04: Build is refused before it starts (source the App cannot read). Read only: never presses a Build button, never Request Access (it sends to a person), never a grant.
// Journey: Home > Get Started > Open run <name> > Build tab > pick use case > Start Use Case MVP with Genie > wizard steps up to the refusal.
// Args: --name c47c_run1 --uc "Flag Duplicate Sales Entries" --uc2 "Flag Unusual Sales Transactions" --vp desktop|laptop|phone|all [--expect-fixed 1 (integ31: grant list must be exactly READ METADATA)]
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args(); const out = a.out;
const NAME = a.name || 'c47c_run1';
const UCS = [a.uc || 'Flag Duplicate Sales Entries', a.uc2 || 'Flag Unusual Sales Transactions'];
const SESSION = a.session || '1796675406462621738';
const FIXED = !!a['expect-fixed'];
const res = results(out, { walk: 'cujc_refusal', run: NAME, ucs: UCS, expectFixed: FIXED });
const browser = await launch();
const vps = !a.vp || a.vp === 'all' ? Object.keys(VIEWPORTS) : a.vp.split(',');
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const scrub = (s) => String(s).replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '<email>');
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;
// Never press anything that starts a build or sends a request to a person.
const FORBIDDEN = /^(All Good, Build it Now|Build with these choices|Build Now|Build custom|Rebuild|Request Access|Request permission|Let go\/inspire read|Grant)/i;
const safeClick = async (loc) => {
  const n = (await loc.innerText().catch(() => '')).trim() || (await loc.getAttribute('aria-label').catch(() => '')) || '';
  if (FORBIDDEN.test(n)) throw new Error(`refused to press "${n}"`);
  await loc.click();
};

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const n0 = ctx.net.length;
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  r.network = ctx.net.slice(n0).map((x) => x.line);
  r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const body = (page) => page.locator('body').innerText();
const dialogText = (page) => page.locator('[role=dialog]').last().innerText().catch(() => '');
const buttons = (page) => page.evaluate(() => [...document.querySelectorAll('[role=dialog] button, [role=dialog] a')].filter((e) => e.offsetParent).map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60)).filter(Boolean));

for (const viewport of vps) for (const theme of THEMES) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.net = []; ctx.api = [];
  const { page } = ctx;
  const tag = `${viewport}_${theme}`;
  page.on('response', async (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith('/api/') && r.request().method() !== 'OPTIONS') ctx.api.push(`${r.status()} ${r.request().method()} ${u.pathname}`);
    if (!/\/api\/inspire\/implement\/(preflight|context|app-reads)/.test(u.pathname) || r.request().method() === 'OPTIONS') return;
    const txt = scrub(await r.text().catch(() => ''));
    const ent = { line: `${r.status()} ${r.request().method()} ${u.pathname}`, status: r.status(), path: u.pathname, body: txt, at: Date.now() };
    ctx.net.push(ent);
    if (u.pathname.endsWith('/preflight')) appendFileSync(`${out}/preflight_${tag}.txt`, `${ent.line}\n${txt.slice(0, 6000)}\n\n`);
  });
  const lastPreflight = () => [...ctx.net].reverse().find((x) => x.path.endsWith('/preflight') && x.status === 200);
  try {
    await row(ctx, 'C04_reach', 'Home > Get Started > open run > Build tab', async () => {
      await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
      await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
      const sm = page.getByRole('button', { name: /^Show \d+ more run/ });
      const open = page.getByRole('button', { name: `Open run ${NAME}` });
      await open.or(sm).first().waitFor({ timeout: 240000 });
      if (!(await open.count())) { await sm.click(); await settle(page, 1500); }
      const nOpen = await open.count(); let hit = false;
      for (let i = 0; i < nOpen && !hit; i++) {
        await open.nth(i).click({ timeout: 10000 });
        await page.getByRole('checkbox', { name: /^Select (?!all)/ }).first().waitFor({ state: 'attached', timeout: 180000 });
        if (!SESSION || page.url().includes(SESSION)) { hit = true; break; }
        await page.getByRole('button', { name: /^01\b/ }).click(); await settle(page, 2500);
        if (!(await open.count())) { await sm.click().catch(() => {}); await settle(page, 1500); }
      }
      if (!hit) throw new Error(`no run ${NAME} with session ${SESSION} among ${nOpen}`);
      await page.getByRole('button', { name: /^04\b/ }).click();
      await page.getByRole('button', { name: 'Start Use Case MVP with Genie' }).first().waitFor({ timeout: 180000 });
      await settle(page, 2000);
      writeFileSync(`${out}/build_${tag}.txt`, scrub((await body(page)).slice(0, 6000)));
      return { detail: page.url().replace(APP, '') };
    });
    for (const [k, title] of UCS.entries()) {
      const P = k === 0 ? 'C04' : 'C04b';
      await row(ctx, `${P}_card`, `Build tab card for "${title}": needs-access / waits-for-access state (REQ-041/042, BUG-01 M1)`, async () => {
        await page.getByRole('button', { name: new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).first().click(); await settle(page, 2000);
        const t = scrub(await body(page));
        writeFileSync(`${out}/${P}_card_${tag}.txt`, t.slice(0, 6000));
        const acc = (t.match(/[^\n]*(needs access|waiting for access|cannot read|Access needed|Permission needed)[^\n]*/gi) || []).slice(0, 4);
        const start = await page.getByRole('button', { name: 'Start Use Case MVP with Genie' }).count();
        const bn = await page.locator('[data-build-now]').count();
        return { detail: `accessLines=${JSON.stringify(acc)} startButtons=${start} buildNowButtons=${bn}`, rag: acc.length ? 'PASS' : 'AMBER', cause: acc.length ? undefined : 'card shows no needs-access/waiting state before the wizard (access is only learned in the wizard preflight)' };
      });
      let wizardOpen = false; let finalText = '';
      await row(ctx, `${P}_wizard`, `Wizard for "${title}" steps to the refusal`, async () => {
        await safeClick(page.getByRole('button', { name: 'Start Use Case MVP with Genie' }).first());
        await page.getByRole('dialog').first().waitFor({ timeout: 60000 }); wizardOpen = true;
        for (let t = 0; t < 6; t++) {
          await page.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
          const retry = page.locator('[data-wizard-load-error] button'); if (!(await retry.count())) break;
          await retry.first().click(); await page.waitForTimeout(2000);
        }
        await settle(page, 3000);
        const seen = [];
        for (let s = 0; s < 8; s++) {
          await page.getByText(/Counting the rows|Checking access/).first().waitFor({ state: 'detached', timeout: 60000 }).catch(() => {});
          const txt = scrub(await dialogText(page)); seen.push(txt.split('\n').find((l) => /^Step \d/.test(l)) || `s${s}`);
          writeFileSync(`${out}/${P}_step${s}_${tag}.txt`, txt.slice(0, 6000));
          if (await page.locator('[data-permission-dialog]').count()) { seen.push('permission-dialog-open'); break; }
          const next = page.getByRole('dialog').getByRole('button', { name: /^(Next|Continue)/ }).first();
          if (!(await next.count()) || (await next.isDisabled())) break;
          await safeClick(next); await settle(page, 3000);
        }
        await page.getByText(/Counting the rows|Checking access/).first().waitFor({ state: 'detached', timeout: 60000 }).catch(() => {});
        finalText = scrub(await dialogText(page));
        writeFileSync(`${out}/${P}_final_${tag}.txt`, finalText.slice(0, 8000) + '\n---BUTTONS\n' + (await buttons(page)).join('\n'));
        const refused = await page.locator('[data-source-refused]').count();
        return { detail: `steps=${seen.join(' > ')}; refusalShown=${refused}`, rag: refused ? 'PASS' : 'FAIL', cause: refused ? undefined : 'wizard never showed the source refusal (data-source-refused)' };
      });
      if (!wizardOpen) continue;
      const mode = k === 0 ? 'full' : 'core';
      await row(ctx, `${P}_plain`, 'Plain one-sentence refusal, no Build button (REQ-037/REQ-418)', async () => {
        const sentence = scrub(await page.locator('[data-source-refused]').first().innerText().catch(() => ''));
        const btn = await buttons(page);
        const build = btn.filter((b) => /Build it Now|Build with these choices|^Build\b/i.test(b));
        const ok = /The App cannot read its sources yet/.test(sentence) && sentence.split(/[.!?]\s/).length <= 2 && !build.length;
        return { detail: `sentence="${sentence}" buildButtons=${JSON.stringify(build)} buttons=${JSON.stringify(btn)}`, rag: ok ? 'PASS' : 'FAIL', cause: ok ? undefined : 'refusal not one plain sentence or a Build button is still offered' };
      });
      await row(ctx, `${P}_grants`, 'Grant list lists ONLY the missing grants (expect exactly READ METADATA after integ31; REQ-131/137)', async () => {
        const pf = lastPreflight();
        let j = {}; try { j = JSON.parse(pf?.body || '{}'); } catch { /* not json */ }
        const stm = j?.permission?.statements || j?.checks?.sources?.permission?.statements || [];
        const all = JSON.stringify(j);
        const grants = stm.length ? stm : (all.match(/GRANT [A-Z ]+ ON [^"\\]+/g) || []);
        const kinds = [...new Set(grants.map((g) => (String(g).match(/GRANT ([A-Z ]+?) ON/) || [])[1]).filter(Boolean))];
        const dlg = await page.locator('[data-permission-dialog]').count();
        let dialogSql = '';
        if (dlg) { const det = page.locator('[data-permission-advanced] summary'); if (await det.count()) await det.first().click().catch(() => {}); dialogSql = scrub(await page.locator('[data-permission-dialog]').innerText()); writeFileSync(`${out}/${P}_dialog_${tag}.txt`, dialogSql); }
        const onlyRM = kinds.length === 1 && kinds[0] === 'READ METADATA';
        writeFileSync(`${out}/${P}_grants_${tag}.json`, JSON.stringify({ grants, kinds, dialogOpen: dlg }, null, 1));
        const rag = onlyRM ? (dlg ? 'PASS' : 'AMBER') : 'FAIL';
        return { detail: `preflightGrantKinds=${JSON.stringify(kinds)} grants=${JSON.stringify(grants).slice(0, 700)} permissionDialogOpen=${dlg}`, rag, cause: onlyRM ? (dlg ? undefined : 'only READ METADATA listed in the preflight body, but no control in the wizard opens Permission Required (text points to it)') : (FIXED ? 'integ31 expected exactly READ METADATA' : 'EXPECTED RED on integ28: F03 (sourceAccess.js:163-165 reads grant rows with the person token) not installed yet') };
      });
      if (mode !== 'full') { await page.keyboard.press('Escape').catch(() => {}); await settle(page, 1000); await closeWizard(page); continue; }
      await row(ctx, `${P}_checkagain`, 'Check again re-runs the preflight (REQ-042)', async () => {
        const adv = page.getByRole('button', { name: /Change checks and plan/ });
        if (await adv.count()) await adv.first().click().catch(() => {});
        await settle(page, 800);
        const ca = page.getByRole('button', { name: /^(Check again|Try again)$/ });
        const found = await ca.count();
        if (!found) return { detail: 'no Check again / Try again control anywhere on the refusal step', rag: 'FAIL', cause: 'REQ-042: wizard refusal offers only Request Access; Check again exists only after a send (RequestAccessBar.jsx tryAgain) and in InspirePage reads card' };
        const before = ctx.net.filter((x) => x.path.endsWith('/preflight')).length; const a0 = ctx.api.length;
        const label = (await ca.first().innerText()).trim();
        await safeClick(ca.first()); await settle(page, 6000);
        const after = ctx.net.filter((x) => x.path.endsWith('/preflight')).length;
        const calls = ctx.api.slice(a0);
        return { detail: `pressed "${label}"; preflight calls before=${before} after=${after}; api calls after click=${JSON.stringify(calls)}`, rag: after > before ? 'PASS' : 'FAIL', cause: after > before ? undefined : `"${label}" did not re-run preflight (only the calls listed)` };
      });
      await row(ctx, `${P}_leaks`, 'No App SP uuid / internal advice in user text (REQ-131 plain words)', async () => {
        const txt = scrub(await page.evaluate(() => [...document.querySelectorAll('[role=dialog]')].map((d) => { const c = d.cloneNode(true); c.querySelectorAll('details, [data-permission-box], [data-permission-steps]').forEach((x) => x.remove()); const h = document.createElement('div'); h.style.cssText = 'position:absolute;left:-9999px;width:600px'; h.appendChild(c); document.body.appendChild(h); const t = c.innerText; h.remove(); return t; }).join('\n')));
        writeFileSync(`${out}/${P}_visible_${tag}.txt`, txt.slice(0, 8000));
        const uu = [...new Set(txt.match(UUID) || [])].map((u) => u.slice(0, 8) + '...');
        const adv = txt.match(/[^\n]*(CREATE SCHEMA|service principal|PERMISSION_DENIED|ABAC|GRANT )[^\n]*/gi) || [];
        return { detail: `uuidsInVisibleText=${JSON.stringify(uu)} internalAdvice=${JSON.stringify(adv.slice(0, 4)).slice(0, 500)}`, rag: uu.length || adv.length ? 'FAIL' : 'PASS', cause: uu.length || adv.length ? 'internal id/advice in visible wizard text (see detail)' : undefined };
      });
      await row(ctx, `${P}_history`, 'Readiness counting history visible (REQ-185)', async () => {
        const t = finalText; const h = (t.match(/[^\n]*(history|days|1,670 records|rows to work with|whole groups)[^\n]*/gi) || []).slice(0, 4);
        return { detail: `lines=${JSON.stringify(h)}`, rag: h.length ? 'PASS' : 'AMBER', cause: h.length ? undefined : 'no readiness/history line on the refusal step; REQ-185 not visible here' };
      });
      await closeWizard(page);
    }
  } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
async function closeWizard(page) {
  for (let i = 0; i < 6 && await page.getByRole('dialog').count(); i++) {
    const c = page.getByRole('dialog').last().getByRole('button', { name: /^(Close|Cancel)$/ }).first();
    if (await c.count()) await c.click({ timeout: 5000 }).catch(() => {}); else await page.keyboard.press('Escape');
    await page.waitForTimeout(1200);
  }
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
