// C49 WS-CUJ-C wizardrows: one row per REQ of coord47/ws/walklist/cuj_c_wizard.md, read only. Never presses Build / "All Good, Build it Now" / Build Now / Request Access / any grant / "Accept and save".
// Journey per cell: Home > Get Started > Open run > Review tab > Build tab > unbuilt use case > wizard: Standard path (4 steps), then Advanced path (every step, Create a new App, Fast pages/Delta line) > value Edit dialog > failure email CLEARED and asserted empty (rule 7) > close.
// A row that needs a build (or a state this walk must not create) is WAIT-BUILD with its reason. A row with its own console error / page error / 4xx-5xx is FAIL (nothing is filtered).
// Args: --out dir --name c47c_run1 --session 1796675406462621738 --uc "Trace Revenue Swings to Drivers" --built "Flag Duplicate Sales Entries" --vp desktop,phone --theme light,dark
import { appendFileSync, writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args(); const out = a.out;
const NAME = a.name || 'c47c_run1'; const SESSION = a.session || '1796675406462621738';
const UC = a.uc || 'Trace Revenue Swings to Drivers'; const BUILT = a.built || 'Flag Duplicate Sales Entries';
const VPS = String(a.vp || 'desktop,phone').split(','); const THS = String(a.theme || 'light,dark').split(',');
const res = results(out, { walk: 'cujc_wizardrows', session: SESSION, run: NAME, uc: UC });
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const ONLY = a.only ? new Set(String(a.only).split(',')) : null; // re-walk of single rows: the Review and Build tab rows only
const rx = (s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));

for (const viewport of VPS) for (const theme of THS) {
  const ctx = await openContext(browser, { viewport, theme });
  const { page } = ctx; ctx.bodies = []; ctx.net = [];
  page.on('response', async (r) => {
    const u = new URL(r.url()); if (u.host !== new URL(APP).host || !u.pathname.startsWith('/api/') || r.request().method() === 'OPTIONS') return;
    ctx.net.push({ m: r.request().method(), p: u.pathname, s: r.status() });
    if (r.status() >= 400) ctx.bodies.push(`${r.status()} ${u.pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`);
  });
  const dlg = () => page.getByRole('dialog').filter({ hasText: 'START USE CASE MVP' }).last();
  const body = () => page.locator('body').innerText();
  const done = new Set(); const S = { std: [], adv: [], D: {} };

  // One row = one REQ: own screenshot, own console/page errors and 4xx/5xx. fn returns { rag, detail, cause }.
  async function row(id, title, fn, { wait = false } = {}) {
    if (done.has(id) || (ONLY && !ONLY.has(id))) return null; done.add(id);
    const m = mark(ctx.log); const b0 = ctx.bodies.length; const r = { id, title, viewport, theme };
    try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, 400);
    r.shot = `shots/${id}_${viewport}_${theme}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
    Object.assign(r, since(ctx.log, m)); if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
    r.url = page.url().replace(APP, '');
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    if (r.error) { r.rag = 'FAIL'; r.cause = r.cause || 'harness-or-product: ' + r.error; } else if (dirty && !wait) { r.rag = 'FAIL'; r.cause = r.cause || 'product: console/4xx-5xx in this row'; } else r.rag = r.rag || 'PASS';
    res.rows.push(r); res.save();
    note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`.slice(0, 400));
    return r;
  }
  const W = (id, title, reason) => row(id, title, async () => ({ rag: 'WAIT-BUILD', detail: reason }), { wait: true });
  const probe = () => dlg().evaluate((el) => {
    const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
    const clipped = [...el.querySelectorAll('button,input,textarea')].filter(vis).filter((e) => { const r = e.getBoundingClientRect(); return r.right > innerWidth + 1 || r.left < -1; }).map((e) => (e.innerText || e.getAttribute('aria-label') || e.tagName).slice(0, 30));
    const ta = el.querySelector('[data-vibes] textarea'); const tb = ta && ta.getBoundingClientRect();
    const ps = el.querySelector('[data-picked-summary]');
    return { labels: el.querySelectorAll('[data-wizard-header] ol li').length, loading: !!el.querySelector('[data-step-bar-loading]'), folds: el.querySelectorAll('button[aria-expanded="true"]').length, folded: el.querySelectorAll('[data-fold-open]').length,
      clipped, overflowX: el.scrollWidth > el.clientWidth + 1, stepText: (el.innerText.match(/Step \d+ of \d+/) || [''])[0],
      vibes: tb ? { top: Math.round(tb.top), bottom: Math.round(tb.bottom), inView: tb.top >= 0 && tb.bottom <= innerHeight } : null,
      picked: ps ? { overflowY: getComputedStyle(ps).overflowY, grows: ps.scrollHeight <= ps.clientHeight + 1 } : null,
      buildNow: [...el.querySelectorAll('[data-build-now]')].map((b) => b.innerText.trim()), defaults: (el.querySelector('[data-build-defaults]') || {}).innerText || '',
      refused: !!el.querySelector('[data-source-refused]'), blocking: !!el.querySelector('[data-app-reads-blocking]'), sendThis: /Send this to/.test(el.innerText) };
  }).catch((e) => ({ err: String(e).slice(0, 100) }));
  const idle = async () => {
    await page.getByText(/Checking access…|Counting the rows|Checking the data|Listing the Apps/).first().waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
  };
  const nextStep = async () => {
    const n = dlg().getByRole('button', { name: /^Next/ }).first();
    for (let k = 0; k < 20 && (await n.isDisabled()); k++) await page.waitForTimeout(3000);
    if (await n.isDisabled()) throw new Error('Next stayed disabled 60 s');
    await n.click(); await settle(page, 2000); await idle();
  };

  try {
    // ---- Review tab (list rows)
    await row('REQ-512e', 'Review row: no Domain column, Build MVP and Generate docs in the row', async () => {
      let hit = false;
      for (let attempt = 0; attempt < 3 && !hit; attempt++) {
        await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
        await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
        const sm = page.getByRole('button', { name: /^Show \d+ more run/ }); const open = page.getByRole('button', { name: `Open run ${NAME}` });
        await open.or(sm).first().waitFor({ timeout: 240000 });
        if (await sm.count()) { await sm.first().click(); await settle(page, 3000); }
        await open.first().waitFor({ timeout: 30000 }).catch(() => {});
        const nOpen = await open.count();
        for (let i = 0; i < nOpen && !hit; i++) {
          await open.nth(i).click({ timeout: 10000 });
          await page.getByRole('checkbox', { name: /^Select (?!all)/ }).first().waitFor({ state: 'attached', timeout: 180000 });
          if (page.url().includes(SESSION)) { hit = true; break; }
          await page.getByRole('button', { name: /^01\b/ }).click(); await settle(page, 2500);
          if (!(await open.count())) { await sm.first().click().catch(() => {}); await settle(page, 2500); }
        }
        note(`reach attempt ${attempt} runs=${nOpen} hit=${hit}`);
      }
      if (!hit) throw new Error(`no run ${NAME} with session ${SESSION}`);
      await page.getByRole('button', { name: /^03\b/ }).click(); await settle(page, 2500);
      await page.locator('[data-use-case-row]').first().waitFor({ timeout: 120000 });
      const t = await body(); writeFileSync(`${out}/review_${viewport}_${theme}.txt`, t.slice(0, 9000));
      const r0 = page.locator('[data-use-case-row]').first();
      const heads = (await page.locator('[role=columnheader], th').allInnerTexts()).map((x) => x.trim()).filter(Boolean);
      const rowText = await r0.innerText();
      const hasDomainCol = heads.some((h) => /^domain$/i.test(h));
      const hasBuild = (await page.locator('[data-use-case-row]').nth(2).getByRole('button', { name: /Build MVP|Open MVP/ }).count()) > 0; const hasDocs = /Generate docs/.test(rowText);
      return { rag: !hasDomainCol && hasBuild && hasDocs ? 'PASS' : 'FAIL', detail: `column headers=${JSON.stringify(heads.slice(0, 10))}; Build/Open MVP in row=${hasBuild}; Generate docs in row=${hasDocs}`, cause: hasDomainCol || !hasBuild || !hasDocs ? 'Review row still has a Domain column or lacks Build MVP / Generate docs' : undefined };
    });
    await row('REQ-512d', 'Review shows no Build next panel', async () => {
      const t = await body(); const n = await page.locator('[data-build-next-step]').count(); const txt = /Build next on the same data|Build next/i.test(t);
      return { rag: !n && !txt ? 'PASS' : 'FAIL', detail: `Build next panels=${n}, text mentions=${txt}`, cause: n || txt ? 'Review still shows a Build next panel (REQ-511 D3 replaced it with the run box)' : undefined };
    });
    await row('REQ-595', 'Sort by value (value a year header toggles the order)', async () => {
      const sel = page.locator('select').filter({ has: page.locator('option[value="value:asc"]') }).first();
      const vals = async () => (await page.locator('[data-use-case-row]').evaluateAll((l) => l.slice(0, 10).map((e) => (e.innerText.match(/\$([\d.,]+)\s*([KM]?)/) || [])[0] || ''))).join('|');
      let before; let after; let how;
      if (viewport === 'phone') {
        how = 'Sort by select (phone)'; await sel.selectOption('value:desc'); await settle(page, 600); before = await vals(); await sel.selectOption('value:asc'); await settle(page, 800); after = await vals(); await sel.selectOption('value:desc');
      } else {
        how = 'VALUE A YEAR header'; const h = page.getByRole('columnheader', { name: /VALUE A YEAR/i }).or(page.locator('th,button').filter({ hasText: /^VALUE A YEAR/i })).first();
        before = await vals(); await h.click(); await settle(page, 800); after = await vals(); await h.click().catch(() => {}); await settle(page, 600);
      }
      return { rag: before !== after ? 'WAIT-BUILD' : 'FAIL', detail: `sort by value works via ${how}: before=${before} after=${after}; the other half (do not say Build 2 MVP while both failed) needs failed builds`, cause: before === after ? 'changing the value sort does not reorder the rows' : undefined };
    });
    await W('REQ-595b', 'MVP built count counts only succeeded builds', `needs failed builds: Review shows "MVPS LIVE" ${((await body()).match(/(\d+)\s*\n?MVPS LIVE|MVPS LIVE\s*\n?(\d+)/) || []).slice(1).join('')} while the 3 session MVPs are still building (settled states needed)`);
    await row('REQ-144', 'Rename: opening the field selects the whole name; no joined old+new name', async () => {
      const r = page.locator('[data-use-case-row]').nth(2); const title = UC;
      const btn = page.getByRole('button', { name: `Rename ${title}` }).first();
      if (!(await btn.count())) { await r.hover(); }
      if (!(await btn.count())) return { rag: 'WAIT-BUILD', detail: `no Rename button anywhere on the Review list (${(await page.getByRole('button', { name: /^Rename /i }).count())} found): UseCaseRow only renders it when ResultsPage.jsx:1315 passes onRename (canManage && inspireDb && warehouseId && selectedSessionId); the rename fix (select all, no joined names) could not be exercised` };
      await btn.click(); const f = page.getByRole('textbox', { name: `Use case name for ${title}` }); await f.waitFor({ timeout: 8000 });
      const sel = await f.evaluate((e) => [e.selectionStart, e.selectionEnd, e.value.length]); await page.keyboard.press('Escape'); await settle(page, 600);
      const ok = sel[0] === 0 && sel[1] === sel[2];
      return { rag: ok ? 'PASS' : 'FAIL', detail: `selection start/end/len=${sel.join('/')}; closed with Escape, nothing saved`, cause: ok ? undefined : 'rename field does not select the whole current name on open' };
    });
    // ---- Build tab
    await row('REQ-267', 'Build tab loads (app-reads) with no 500 and no console error', async () => {
      await page.getByRole('button', { name: /^04\b/ }).click(); await page.getByRole('button', { name: new RegExp(UC) }).first().waitFor({ timeout: 180000 }); await settle(page, 3000);
      const reads = ctx.net.filter((n) => /app-reads/.test(n.p)).map((n) => `${n.s} ${n.p.split('/').pop()}`);
      writeFileSync(`${out}/build_${viewport}_${theme}.txt`, (await body()).slice(0, 8000));
      return { detail: `app-reads calls: ${[...new Set(reads)].join(', ') || 'none'}` };
    });
    await row('REQ-545', 'Built use case header: score box; Vibe, Uninstall, More in one left-aligned row under the name', async () => {
      await page.getByRole('button', { name: new RegExp(BUILT) }).first().click(); await settle(page, 2500);
      await page.evaluate(() => { const h = [...document.querySelectorAll('h1,h2,h3')].find((e) => /Flag Duplicate Sales Entries/.test(e.innerText) && e.getBoundingClientRect().left > (innerWidth < 600 ? 0 : 200)); if (h) h.scrollIntoView({ block: 'start' }); }); await page.waitForTimeout(500);
      const g = await page.evaluate(() => {
        const h = [...document.querySelectorAll('h1,h2,h3')].find((e) => /Flag Duplicate Sales Entries/.test(e.innerText) && e.getBoundingClientRect().left > (innerWidth < 600 ? 0 : 200)) || document.querySelector('main h2');
        const nm = h && h.getBoundingClientRect(); const bs = [...document.querySelectorAll('button,a')].filter((b) => /Open App|Add or change features|Vibe|Uninstall this use case|^More|Use case details/.test(b.innerText.trim()) && b.getBoundingClientRect().top > (nm ? nm.bottom - 2 : 0) && b.getBoundingClientRect().top < (nm ? nm.bottom + (innerWidth < 600 ? 260 : 140) : 999));
        const rs = bs.map((b) => { const r = b.getBoundingClientRect(); return { t: b.innerText.trim().slice(0, 30), top: Math.round(r.top), left: Math.round(r.left), right: Math.round(r.right) }; });
        return { name: nm && { left: Math.round(nm.left), bottom: Math.round(nm.bottom) }, rs };
      });
      const tops = g.rs.map((x) => x.top); const sameRow = tops.length >= 2 && Math.max(...tops) - Math.min(...tops) < 12;
      const labels = g.rs.map((x) => x.t); const hasAll = labels.some((l) => /Add or change|Vibe/.test(l)) && labels.some((l) => /Uninstall/.test(l));
      const leftAligned = g.name && g.rs.length && Math.abs(Math.min(...g.rs.map((x) => x.left)) - g.name.left) < 12;
      const ok = (sameRow || viewport === 'phone') && hasAll && leftAligned;
      return { rag: ok ? 'PASS' : 'FAIL', detail: `name=${JSON.stringify(g.name)} actions=${JSON.stringify(g.rs)} sameRow=${sameRow} leftAligned=${leftAligned}; labels read "Add or change features", "Uninstall", "Use case details" (no More)`, cause: ok ? undefined : 'header actions are not one left-aligned row under the name' };
    });
    await row('REQ-554', 'Nudge to build another: shown for a built use case, absent for an unbuilt one', async () => {
      await page.locator('[data-build-another]').first().waitFor({ timeout: 8000 }).catch(() => {}); const onBuilt = await page.locator('[data-build-another]').count(); const bt = onBuilt ? (await page.locator('[data-build-another]').first().innerText()).slice(0, 160) : '';
      await page.getByRole('button', { name: new RegExp(UC) }).first().click(); await settle(page, 2000);
      const onUnbuilt = await page.locator('[data-build-another]').count();
      return { rag: onBuilt && !onUnbuilt ? 'PASS' : 'FAIL', detail: `nudge on built=${onBuilt} ("${bt.replace(/\n/g, ' ')}"), on unbuilt=${onUnbuilt}`, cause: onBuilt && !onUnbuilt ? undefined : 'nudge missing on a built use case or shown on an unbuilt one (note: nudge may be dismissed per run in localStorage)' };
    });
    await row('REQ-182', 'Build card/wizard carry no "currency not known" or doubled quality wording', async () => {
      const t = await body(); const bad = (t.match(/currency not known/gi) || []).length; return { rag: bad ? 'FAIL' : 'PASS', detail: `"currency not known" occurrences=${bad} on the Build tab (only the visible wording is checked; the swap/KPI rewrite is a build-time agent test)`, cause: bad ? 'REQ-116 wording still on the Build card' : undefined };
    });
    if (ONLY) { await ctx.context.close(); continue; }
    // ---- wizard open, Standard path
    await page.getByRole('button', { name: 'Start Use Case MVP with Genie' }).first().click();
    const samples = [];
    for (let k = 0; k < 60; k++) { const p = await probe(); if (p.labels !== undefined) samples.push(`${p.loading ? 'L' : ''}${p.labels}`); if (p.labels && !p.loading && k > 3) break; await page.waitForTimeout(150); }
    for (let k = 0; k < 4; k++) {
      await page.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const t = page.locator('[data-wizard-load-error] button'); if (!(await t.count())) break; await t.click(); await page.waitForTimeout(2000);
    }
    await dlg().getByRole('button', { name: /^Next/ }).first().waitFor({ timeout: 60000 }); await settle(page, 1500);
    const stdCounts = [];
    for (let s = 0; s < 6; s++) {
      await idle(); const p = await probe(); const t = await dlg().innerText(); S.std.push({ t, p }); stdCounts.push(`${p.stepText}/${p.labels}`);
      writeFileSync(`${out}/std${s}_${viewport}_${theme}.txt`, t + '\n---\n' + JSON.stringify(p));
      if (s === 0) await row('REQ-166', 'Step bar: no labels while loading, constant count after, steps fit', async () => {
        const nz = [...new Set(samples.filter((x) => !x.startsWith('L') && x !== '0'))]; const early = samples.filter((x) => x.startsWith('L') && !/^L0$/.test(x));
        const isHow = /How should I build the App\?/.test(t);
        const ok = isHow && !early.length && nz.length <= 1 && !p.clipped.length;
        return { rag: ok ? 'PASS' : 'FAIL', detail: `open samples=${samples.join(',')}; first page How should I build the App? ${isHow}; clipped controls=${JSON.stringify(p.clipped)}`, cause: ok ? undefined : 'step bar shows labels during loading, changes count, or a control is clipped at this width' };
      });
      if (!(await dlg().getByRole('button', { name: /^Next/ }).count())) break;
      await nextStep();
    }
    // ---- Standard Build step
    const std = S.std[S.std.length - 1]; const sT = std.t;
    await row('RULE7_std', 'Rule 7: Change failure emails, field CLEARED and asserted empty (Standard Build step)', async () => {
      await dlg().getByRole('button', { name: 'Change failure emails' }).click(); await settle(page, 1200);
      const el = dlg().getByText(/failure emails \(comma/i).first().locator('xpath=following::*[self::input or self::textarea][1]'); await el.waitFor({ state: 'visible', timeout: 15000 });
      const before = await el.inputValue(); await el.fill(''); await el.press('Tab'); await page.waitForTimeout(800);
      const chips = await dlg().getByRole('button', { name: /^Remove /i }).count(); const v = await el.inputValue();
      if (v !== '' || chips) throw new Error(`failure email not empty: "${v}" chips=${chips}`);
      return { detail: `failure email before="${before}" after="" chips=0` };
    });
    await settle(page, 1500); await idle();
    const sp = await probe(); const sT2 = await dlg().innerText(); S.D.stdLast = sT2;
    await row('REQ-483', 'No source the App cannot read: Build is on, no waiting box', async () => {
      const btn = dlg().getByRole('button', { name: 'All Good, Build it Now', exact: true });
      for (let k = 0; k < 30 && (await btn.isDisabled().catch(() => true)); k++) await page.waitForTimeout(3000);
      const on = !(await btn.isDisabled().catch(() => true));
      const ok = on && !sp.blocking && !sp.sendThis && !sp.refused;
      return { rag: ok ? 'PASS' : 'FAIL', detail: `All Good, Build it Now enabled=${on} (waited up to 90 s); blocking box=${sp.blocking}; Send this to=${sp.sendThis}; refusal=${sp.refused}; NOT pressed`, cause: ok ? undefined : 'Build stays off or an App-read blocking box shows although the App can read every source' };
    });
    await row('REQ-670', 'Standard path asks no "filter rows by column"; Advanced shows filters only as optional', async () => {
      const all = S.std.map((x) => x.t).join('\n'); const m = all.match(/[^\n]*(filter rows|Table filters|by column|Focus on part)[^\n]*/gi) || [];
      return { rag: m.length ? 'FAIL' : 'PASS', detail: `Standard texts mentioning filters=${JSON.stringify(m.slice(0, 3))}`, cause: m.length ? 'Standard build asks for row filters the person never asked for' : undefined };
    });
    await row('REQ-486', 'All Good, Build it Now dialog stays until progress is in view', async () => ({ rag: 'WAIT-BUILD', detail: `the cover ("Starting your build") only exists after pressing All Good, Build it Now, which this walk never does; the button is present: ${(await dlg().getByRole('button', { name: 'All Good, Build it Now', exact: true }).count())} (BuildStarting.jsx, ImplementWizard.jsx submit)` }), { wait: true });
    // ---- Advanced path
    await dlg().locator('[data-step-go=how]').click(); await settle(page, 1500);
    await dlg().getByText('Advanced MVP build settings').first().click(); await settle(page, 1000);
    let picked = false; let groupsTried = false; const folds = []; let early = null; let cnts = [];
    for (let s = 0; s < 16; s++) {
      await idle(); let p = await probe(); let t = await dlg().innerText();
      if (!picked && /Where does the App of this use case go\?/.test(t) && (await dlg().getByText('Create a new App', { exact: true }).count())) {
        picked = true; await dlg().getByText('Create a new App', { exact: true }).first().click(); await settle(page, 2000); p = await probe(); t = await dlg().innerText();
      }
      S.adv.push({ t, p }); cnts.push(p.stepText); folds.push(`${s}:${p.folds}`); writeFileSync(`${out}/adv${s}_${viewport}_${theme}.txt`, t + '\n---\n' + JSON.stringify(p));
      if (/What should the First run cover\?/.test(t) && !groupsTried) {
        groupsTried = true; const n0 = ctx.net.length;
        await row('REQ-314', 'Load groups (group-counts) answers, no 500', async () => {
          const chg = dlg().getByRole('button', { name: /^Change\b/ }); const nc = Math.min(await chg.count(), 4); let opened = '';
          for (let i = 0; i < nc && !ctx.net.slice(n0).some((n) => /group-counts/.test(n.p)); i++) { await chg.nth(i).click().catch(() => {}); await settle(page, 2500); if (await page.getByRole('dialog').count() > 1) { await page.keyboard.press('Escape'); await settle(page, 600); } }
          const g = ctx.net.slice(n0).filter((n) => /group-counts/.test(n.p)); opened = (await page.getByRole('dialog').last().innerText().catch(() => '')).slice(0, 200).replace(/\n/g, ' ');
          if (await page.getByRole('dialog').count() > 1) { await page.keyboard.press('Escape'); await settle(page, 800); }
          if (!g.length) return { rag: 'WAIT-BUILD', detail: `no group-counts call: the Load groups dialog was not reached on this use case (${nc} Change buttons tried; last dialog: ${opened})` };
          return { rag: g.every((x) => x.s === 200) ? 'PASS' : 'FAIL', detail: `group-counts calls=${g.map((x) => x.s).join(',')}`, cause: 'group-counts did not answer 200' };
        });
        p = await probe(); t = await dlg().innerText();
      }
      if (!early && p.buildNow.length && s >= 2) {
        early = { s, label: p.buildNow[0], defaults: p.defaults };
      }
      if (!(await dlg().getByRole('button', { name: /^Next/ }).count())) break;
      await nextStep();
    }
    const last = S.adv[S.adv.length - 1]; const lp = last.p; const lt = last.t;
    await row('REQ-344', 'Early Build button names the steps it keeps as defaults', async () => {
      const ok = early && /^Build with these choices/.test(early.label) && /defaults/i.test(early.defaults);
      return { rag: ok ? 'PASS' : 'FAIL', detail: `at adv step ${early && early.s}: button="${early && early.label}" line="${early && early.defaults}" (NOT pressed)`, cause: ok ? undefined : 'early Build button does not name the defaults it keeps' };
    });
    await row('REQ-328', 'Steps fold one at a time (at most one section open per step)', async () => {
      const bad = folds.filter((f) => Number(f.split(':')[1]) > 1);
      return { rag: bad.length ? 'FAIL' : 'PASS', detail: `open sections per step: ${folds.join(' ')}`, cause: bad.length ? 'a step shows more than one open section' : undefined };
    });
    await row('RULE7_adv', 'Rule 7: Change failure emails, field CLEARED and asserted empty (Advanced Review step)', async () => {
      await dlg().getByRole('button', { name: 'Change failure emails' }).click(); await settle(page, 1200);
      const el = dlg().getByText(/failure emails \(comma/i).first().locator('xpath=following::*[self::input or self::textarea][1]'); await el.waitFor({ state: 'visible', timeout: 15000 });
      const before = await el.inputValue(); await el.fill(''); await el.press('Tab'); await page.waitForTimeout(800);
      const chips = await dlg().getByRole('button', { name: /^Remove /i }).count(); const v = await el.inputValue();
      if (v !== '' || chips) throw new Error(`failure email not empty: "${v}" chips=${chips}`);
      return { detail: `failure email before="${before}" after="" chips=0` };
    });
    const storage = (S.std[S.std.length - 1].t.match(/App storage\s*\n([^\n]+)/) || [])[1] || ''; const storageAdv = (lt.match(/App storage\s*\n([^\n]+)/) || [])[1] || '';
    await row('REQ-010', 'Storage named Fast pages (Lakebase) or Delta, with the reason', async () => {
      const okLine = (l) => /^Fast pages \(Lakebase\)$/.test(l) || /^Delta, because \S/.test(l) || /^Delta tables \(/.test(l);
      const ok = okLine(storage) && okLine(storageAdv);
      return { rag: ok ? 'PASS' : 'FAIL', detail: `Standard (joins an App): "${storage}"; Advanced (new App): "${storageAdv}"`, cause: ok ? undefined : 'App storage line is not Fast pages (Lakebase) / Delta with a reason' };
    });
    await row('REQ-003', 'Review & build: vibes box in full on the first screen, chosen options no scroll of their own', async () => {
      const v = lp.vibes; const pk = lp.picked; const desktop = viewport === 'desktop';
      const ok = v && pk && pk.overflowY !== 'auto' && pk.grows && (!desktop || v.inView);
      return { rag: ok ? 'PASS' : 'FAIL', detail: `vibes box=${JSON.stringify(v)} (viewport h ${page.viewportSize().height}); chosen options=${JSON.stringify(pk)}; first-screen test applies at desktop only (test matrix 1280x800/1024x700); Standard last step vibes=${JSON.stringify(S.std[S.std.length - 1].p.vibes)}`, cause: ok ? undefined : 'vibes box not fully on the first screen or the chosen options scroll on their own' };
    });
    await row('REQ-022', 'MVP build uses only the selected columns and rows', async () => ({ rag: 'WAIT-BUILD', detail: `needs a build (the build SQL and the generated code are checked by rc14/rc15 unit tests). Wizard shows the scope: ${JSON.stringify((lt.match(/(Data it reads|First run)\n[^\n]+/g) || []).slice(0, 3))}; Source tables fold: ${JSON.stringify((S.adv.map((x) => x.t).join('\n').match(/Columns go\/inspire reads[^\n]*/) || []).slice(0, 1))}` }), { wait: true });
    await row('REQ-440', 'Value box Edit opens the value wizard over the MVP wizard, MVP wizard stays on the last step', async () => {
      const ed = dlg().locator('[data-mvp-value]').getByRole('button', { name: 'Edit' }).first();
      if (!(await ed.count())) return { rag: 'WAIT-BUILD', detail: 'no [data-mvp-value] Edit button on the last step of this use case' };
      await ed.click(); const vd = page.getByRole('dialog', { name: /^Calculating Value at Stake for / }); await vd.waitFor({ timeout: 20000 }); await settle(page, 2000);
      const texts = []; let cur = 0;
      for (let k = 0; k < 8; k++) {
        const tx = await vd.innerText().catch(() => ''); texts.push(tx); writeFileSync(`${out}/value${k}_${viewport}_${theme}.txt`, tx);
        const lists = await vd.evaluate((e) => ({ cur: [...e.querySelectorAll('input[list="money-currency-codes"]')].length, win: [...e.querySelectorAll('input[list="money-window-choices"]')].length })).catch(() => ({}));
        S.D.valueLists = S.D.valueLists || { cur: 0, win: 0 }; S.D.valueLists.cur += lists.cur || 0; S.D.valueLists.win += lists.win || 0;
        const nx = vd.getByRole('button', { name: /^Next/ }).first(); if (!(await nx.count()) || (await nx.isDisabled())) break;
        await nx.click(); await settle(page, 1500); cur++;
      }
      const behind = await page.locator('[data-wizard-header]').count(); const stillLast = /Review & build/.test(await page.locator('[data-wizard-header] [aria-current="step"]').innerText().catch(() => ''));
      S.D.valueTexts = texts.join('\n');
      await page.screenshot({ path: `${out}/shots/REQ-440_value_${viewport}_${theme}.png` }).catch(() => {});
      await vd.getByRole('button', { name: /^(Close|Cancel)/ }).first().click().catch(() => page.keyboard.press('Escape')); await settle(page, 1000);
      const ok = behind && stillLast; return { rag: ok ? 'PASS' : 'FAIL', detail: `value wizard steps seen=${texts.length}; MVP wizard behind=${behind}, still on Review & build=${stillLast}; closed without saving (Accept and save never pressed)`, cause: ok ? undefined : 'MVP wizard lost its place when the value wizard opened' };
    });
    await row('REQ-141', 'Value at stake: currency list USD first, closed periods box says All closed periods', async () => {
      const pr = dlg().locator('[data-picked-row]').filter({ hasText: /Target KPI/ }).first();
      if (!(await pr.count())) return { rag: 'WAIT-BUILD', detail: 'no Target KPI row on the Review step to open the measure editor' };
      await pr.getByRole('button', { name: /^Change/ }).first().click(); await settle(page, 2500);
      const seen = []; const lists = { cur: null, win: null };
      for (let k = 0; k < 8; k++) {
        const g = await dlg().evaluate((e) => {
          const c = e.querySelector('input[list="money-currency-codes"]'); const w = e.querySelector('input[list="money-window-choices"]');
          const first = (id) => { const d = document.getElementById(id); return d ? [...d.querySelectorAll('option')].slice(0, 3).map((o) => o.value) : null; };
          return { cur: c ? first('money-currency-codes') : null, win: w ? { ph: w.placeholder, v: w.value, first: first('money-window-choices') } : null, allClosed: /All closed periods/.test(e.innerText) };
        }).catch(() => ({}));
        seen.push(JSON.stringify(g)); if (g.cur) lists.cur = g.cur; if (g.win || g.allClosed) lists.win = g;
        const nx = dlg().locator('[data-money-next]').first(); if (!(await nx.count())) break; await nx.click(); await settle(page, 800);
      }
      writeFileSync(`${out}/measure_${viewport}_${theme}.txt`, (await dlg().innerText()) + '\n---\n' + seen.join('\n'));
      await page.screenshot({ path: `${out}/shots/REQ-141_measure_${viewport}_${theme}.png` }).catch(() => {});
      const back = dlg().getByRole('button', { name: /Back to Summary/ }); if (await back.count()) { await back.first().click(); await settle(page, 1200); }
      if (!lists.cur && !lists.win) return { rag: 'WAIT-BUILD', detail: `the Target KPI Change opens the measure editor but no Currency / closed periods control (MoneyRuleEditor) showed: ${seen.slice(0, 3).join(' ')}` };
      const ok = lists.cur && lists.cur[0] === 'USD' && lists.win && (/All closed periods/.test(JSON.stringify(lists.win)));
      return { rag: ok ? 'PASS' : 'FAIL', detail: `currency list starts ${JSON.stringify(lists.cur)}; periods box ${JSON.stringify(lists.win)}`, cause: ok ? undefined : 'currency list does not start with USD or the periods box does not say All closed periods' };
    });
    // ---- vibes-driven rows: the vibes box is the surface; a vibe needs a built MVP
    const vib = `vibes box present=${!!lp.vibes}; textarea hint="${(await dlg().locator('[data-vibes] textarea').first().getAttribute('placeholder').catch(() => '') || '').slice(0, 90)}"`;
    for (const [id, what] of [['REQ-045', 'Vibe "add a column" works'], ['REQ-047', 'Vibe "Remove the X page" removes it'], ['REQ-246', 'Vibe "Remove the Performance page" leaves no nav item'], ['REQ-286', 'Vibe "plain note under each KPI" is met']]) await W(id, what, `a vibe runs on a built MVP (or is typed into this box before a build); this walk never builds or vibes. ${vib}`);
    await W('REQ-241', 'Build page reports the live version after a keep-previous publish', 'needs a keep-previous publish (v6 live, v7 side App); the 3 session MVPs are still on v1');
    // ---- close
    await row('CLOSE', 'Close the wizard without building', async () => {
      await page.keyboard.press('Escape'); await settle(page, 800); let left = await page.getByRole('dialog').count();
      if (left) { await page.getByRole('button', { name: /^(Close|Cancel)$/ }).first().click().catch(() => {}); await settle(page, 1000); left = await page.getByRole('dialog').count(); }
      return { rag: left ? 'FAIL' : 'PASS', detail: `dialogs left=${left}` };
    });
    // ---- rows with no reachable surface without a build or a state this walk must not create
    const NB = 'needs a build';
    const WAITS = {
      'REQ-037': 'needs a source the App cannot read (preflight refusal); every source is readable (preflight returned no app_unreadable), so the refusal is unreachable read only',
      'REQ-063': `${NB}: the App title is generated; the wizard only shows the App resource name field ("${((S.adv.map((x) => x.t).join('\n')).match(/APP NAME[^\n]*/) || [''])[0]}")`,
      'REQ-101': `${NB}: a failed build with its Build it without the App option`, 'REQ-595c': `${NB}: a failed-build card`,
      'REQ-149': `${NB}: a Lakebase refusal in the Build log`, 'REQ-155': 'needs saving a rename on a use case (rename rewrites the stored instruction); this walk cancels the rename',
      'REQ-200': `${NB}: an unpublished build status`, 'REQ-252': `${NB}: an unpublished build status`, 'REQ-226': 'needs the Permission Required dialog (a refused source); not shown, the App can read every source',
      'REQ-240': 'needs a source table whose catalog does not exist in the workspace', 'REQ-245': `${NB}: a first build's App reading its tables`,
      'REQ-255': 'needs a scope below the analysis minimum (17 usable rows vs 60); this use case has 3,333 rows', 'REQ-256': 'needs a samples.* source; this use case reads inspire_kinds_rc7.c47_walk',
      'REQ-261': 'backend unit tests only (buildDiagnostics, implementScopeRows); no wizard surface',
      'REQ-292': `${NB}: the training row count to compare with the wizard's First run text`,
      'REQ-295': `${NB}: a done build with unread tables / a vibe not met`,
      'REQ-323': `${NB}: the Build click and the queued state`, 'REQ-333': 'agent unit tests (v143 vibes, v142 look); needs a vibe on a built MVP',
      'REQ-346': `${NB}: a repair of a failed build`, 'REQ-349': `${NB}: a grouped build repair`, 'REQ-352': `${NB}: the queued-build overlay after a Build click`,
      'REQ-353': `${NB}: a grouped first run`, 'REQ-355': `${NB}: Try again on a failed build`, 'REQ-356': `${NB}: a failed v1 and a new v2`, 'REQ-386': `${NB}: Try again on an old failed build`,
      'REQ-373': 'needs a new Discover run with Relationships (Start wizard), not a Build wizard surface', 'REQ-382': 'Relationships section sits in the Start wizard Advanced Settings; reaching it needs a new Discover run',
      'REQ-470': 'link/filter journeys sit in the Start wizard; reaching them needs a new Discover run (state change)',
      'REQ-393': 'needs a built experience App of this walk to open its Agent deep link (generated App, owned by other builders)', 'REQ-395': `${NB}: the build progress timer`,
      'REQ-403': `${NB}: a grouped build on a joined dimension column`, 'REQ-404': `${NB}: a shared App page set aside`, 'REQ-419': `${NB}: the build log (ELITE evidence)`, 'REQ-421': 'agent unit tests only (v120 metadata guard)',
      'REQ-527': `${NB}: the generated App design and Genie chat models`, 'REQ-571': 'backend route test only (c28 infographic route)', 'REQ-589': 'agent concurrency unit tests only',
      'REQ-617': `${NB}: a launch with a params ref (run start)`, 'REQ-701': 'repo ledger test only, no UI', 'REQ-AUD-06': 'needs three people (A installs/B runs/C runs); the walk SP is one person',
      'REQ-314': 'the Load groups dialog was not reached (no First run step with a Change that calls group-counts)',
    };
    for (const [id, why] of Object.entries(WAITS)) if (why && !done.has(id)) await W(id, `Row ${id}`, why);
  } catch (e) { note(`cell ${viewport}/${theme} crashed ${String(e.message).split('\n')[0].slice(0, 200)}`); await page.screenshot({ path: `${out}/crash_${viewport}_${theme}.png` }).catch(() => {}); appendFileSync(`${out}/crash.txt`, `${viewport}/${theme}: ${e.stack}\n`); }
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
