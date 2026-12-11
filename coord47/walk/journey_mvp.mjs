// Build MVP walk (desktop light) as the walk SP: Review -> row Build MVP -> Implement wizard -> Build step -> (--submit) Build it.
// RULE 7: failure-email field is CLEARED and asserted empty (screenshot). Never presses Calculate value or Generate docs.
// args: --session <id> --title "<use case title>" [--submit] [--app-walk <appurl>] ; phase 'app' walks a generated App: --phase app --url <url>
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const phase = a.phase || 'build';
const res = results(out, { walk: `journey-mvp-${phase}`, phase, session: a.session || null, title: a.title || null });
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
const browser = await launch();
const ctxs = {};
const getCtx = async (viewport, theme) => {
  const k = `${viewport}/${theme}`;
  if (!ctxs[k]) { const c = await openContext(browser, { viewport, theme }); c.bodies = []; c.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(c.page.url() === 'about:blank' ? APP : r.url()).host) c.bodies.push(`${r.status()} ${new URL(r.url()).host}${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); }); ctxs[k] = c; }
  return ctxs[k];
};
async function row(ctx, id, title, fn, opts = {}) {
  const { page, log, viewport, theme } = ctx; const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, opts.settle ?? 1000);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m)); if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save(); note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const dump = async (page, name) => {
  const root = (await page.locator('[role=dialog]').count()) ? page.locator('[role=dialog]').last() : page.locator('body');
  appendFileSync(`${out}/steps.txt`, `\n=== ${name} ${page.url().replace(APP, '')}\nTEXT: ${(await root.innerText()).replace(/\n+/g, ' / ').slice(0, 2500)}\n` +
    (await page.evaluate(() => [...document.querySelectorAll('[role=dialog] button,[role=dialog] input,[role=dialog] select,[role=dialog] textarea,[role=dialog] [role=radio],[role=dialog] [role=checkbox]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.type || ''}|${e.disabled ? 'DIS' : ''}|${e.checked ? 'CHK' : ''}|${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 80)}|val=${(e.value || '').slice(0, 60)}`)).catch(() => [])).join('\n') + '\n');
};
const text = (page) => page.locator('body').innerText();

if (phase === 'build') {
  const ctx = await getCtx('desktop', 'light'); const { page } = ctx;
  await row(ctx, 'B01_review', 'Open Review of the Discover session', async () => {
    await page.goto(`${APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    await page.getByText(a.title, { exact: true }).first().waitFor({ timeout: 30000 });
  });
  await row(ctx, 'B02_open_wizard', `Press Build MVP on "${a.title}"`, async () => {
    const t = page.getByText(a.title, { exact: true }).first(); await t.scrollIntoViewIfNeeded();
    const rowEl = t.locator('xpath=ancestor::*[.//button[contains(.,"Build MVP")]][1]');
    const btn = rowEl.getByRole('button', { name: /(Re)?Build MVP/ }).first();
    note(`button label: ${(await btn.innerText()).trim()} count-in-row=${await rowEl.getByRole('button', { name: /(Re)?Build MVP/ }).count()}`);
    await btn.click(); await page.locator('[role=dialog]').last().waitFor({ timeout: 30000 }); await settle(page, 4000);
  });
  let built = false, submitted = false, permSeen = '';
  for (let i = 1; i <= 14 && !built; i++) {
    await row(ctx, `B${String(10 + i)}_step`, `Wizard step ${i}`, async () => {
      await dump(page, `step${i}`);
      const perm = page.getByRole('dialog', { name: 'Permission Required' }).or(page.locator('[role=dialog]:has-text("Permission Required")'));
      if (await perm.count()) {
        await perm.last().getByText('Advanced').first().click().catch(() => {}); await page.waitForTimeout(1000);
        writeFileSync(`${out}/permission_${i}.txt`, await perm.last().innerText());
        await perm.last().getByRole('button', { name: 'Try again' }).last().click().catch(() => {}); await page.waitForTimeout(15000);
        writeFileSync(`${out}/permission_${i}_after_retry.txt`, await text(page));
        // the wizard says it falls back to the go/inspire schema: close the modal (never grant) and go on; the row stays visible as AMBER
        if (await perm.count()) { await perm.last().getByRole('button', { name: /^Close$/ }).or(perm.last().locator('button[aria-label*=lose]')).first().click().catch(() => page.keyboard.press('Escape')); await page.waitForTimeout(1500); permSeen = `step ${i}: ${(await perm.last().innerText().catch(() => '')) || 'closed'}`.slice(0, 200); }
      }
      const dlg = page.locator('[role=dialog]').last();
      for (let k = 0; k < 40 && (await dlg.getByRole('button', { name: /^Checking access/ }).count()); k++) await page.waitForTimeout(3000); // b246: the last step shows a disabled "Checking access…" until the access check ends
      if (await dlg.getByRole('button', { name: 'All Good, Build it Now' }).count()) { built = true; return { rag: 'PASS', detail: 'Build step reached' }; }
      const nx = dlg.getByRole('button', { name: /^(Next|Back to summary)/ }).last();
      for (let k = 0; k < 60 && (await nx.isDisabled()); k++) await page.waitForTimeout(3000);
      if (await nx.isDisabled()) throw new Error('Next stays disabled');
      await nx.click(); await settle(page, 2500);
      if (permSeen) { const d = permSeen; permSeen = ''; return { rag: 'AMBER', detail: `Permission Required modal (CREATE SCHEMA refused for the walk SP), fallback taken, ${d}` }; }
    }, { settle: 1500 });
    if (res.rows.at(-1).rag === 'FAIL' && res.rows.at(-1).error) break;
  }
  if (built) {
    await row(ctx, 'B30_failure_email', 'RULE 7: clear failure emails, assert empty', async () => {
      const dlg = page.locator('[role=dialog]').last();
      const ch = dlg.getByRole('button', { name: 'Change failure emails' });
      if (await ch.count()) { await ch.first().click(); await page.waitForTimeout(800); }
      const f = dlg.getByLabel(/^Failure emails/);
      await f.first().scrollIntoViewIfNeeded();
      const before = await f.first().inputValue().catch(() => '(no input)');
      note(`failure emails before: "${before}"`);
      await f.first().fill(''); await f.first().blur(); await page.waitForTimeout(800);
      // chips-style list input: remove any remaining chips
      for (let k = 0; k < 10; k++) { const rm = dlg.locator('[aria-label^="Remove "]'); if (!(await rm.count())) break; await rm.first().click().catch(() => {}); }
      const after = await f.first().inputValue().catch(() => '(no input)');
      const summary = (await dlg.innerText()).match(/Failure emails[^\n]*\n?[^\n]*/)?.[0] || '';
      note(`failure emails after: "${after}" summary="${summary.replace(/\n/g, ' | ')}"`);
      await dump(page, 'build_step_after_clear');
      if (after !== '') throw new Error(`failure-email field not empty: "${after}"`);
      return { before, after, summary };
    });
    // every other email-ish input in the dialog, recorded (not cleared unless it is a failure field)
    if (a.submit) {
      await row(ctx, 'B31_submit', 'All Good, Build it Now', async () => {
        const dlg = page.locator('[role=dialog]').last();
        const emails = await dlg.locator('input').evaluateAll((l) => l.filter((x) => x.offsetParent && /mail/i.test(x.getAttribute('aria-label') || x.placeholder || '')).map((x) => `${x.getAttribute('aria-label') || x.placeholder}=${x.value}`));
        note(`email inputs at submit: ${JSON.stringify(emails)}`);
        const b = dlg.getByRole('button', { name: 'All Good, Build it Now' });
        for (let k = 0; k < 60 && (await b.isDisabled()); k++) await page.waitForTimeout(3000);
        if (await b.isDisabled()) throw new Error('Build it Now stays disabled: ' + (await dlg.innerText()).slice(-600).replace(/\n+/g, ' / '));
        await b.click(); submitted = true;
        await page.waitForTimeout(20000);
        const body = await text(page); writeFileSync(`${out}/after_submit.txt`, body);
        return { emails };
      }, { settle: 5000 });
      if (submitted) {
        await row(ctx, 'B32_build_page', 'Build page after submit', async () => {
          await page.waitForTimeout(15000); writeFileSync(`${out}/build_page.txt`, await text(page));
          writeFileSync(`${out}/build_links.txt`, (await page.evaluate(() => [...document.querySelectorAll('a[href]')].filter((e) => e.offsetParent).map((e) => `${e.innerText.trim().slice(0, 60)}|${e.href}`))).join('\n'));
        });
      }
    }
  }
}
if (phase === 'app') {
  // walk a generated App as the walk SP: --url <app url>; pages found from nav links/tabs, one shot per page desktop light + phone dark
  const url = a.url.replace(/\/$/, '');
  for (const [vp, th] of [['desktop', 'light'], ['phone', 'dark']]) {
    const ctx = await getCtx(vp, th); const { page } = ctx;
    await row(ctx, `A01_open`, `Open generated App ${url}`, async () => {
      const r = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 6000);
      const t = await text(page); writeFileSync(`${out}/app_${vp}_${th}_home.txt`, t);
      return { status: r?.status(), head: t.slice(0, 200).replace(/\n+/g, ' / '), rag: r && r.status() < 400 ? 'PASS' : 'FAIL' };
    });
    const navs = await page.evaluate(() => [...document.querySelectorAll('nav a, nav button, [role=tab], aside a, aside button, header a, header button')].filter((e) => e.offsetParent).map((e) => (e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 60)).filter(Boolean));
    note(`${vp}/${th} nav: ${JSON.stringify([...new Set(navs)])}`);
    let n = 0;
    for (const label of [...new Set(navs)].slice(0, 12)) {
      await row(ctx, `A${String(10 + ++n)}_page`, `App page/tab "${label}"`, async () => {
        await page.getByRole('link', { name: label, exact: true }).or(page.getByRole('tab', { name: label, exact: true })).or(page.getByRole('button', { name: label, exact: true })).first().click({ timeout: 8000 });
        await settle(page, 3000); writeFileSync(`${out}/app_${vp}_${th}_${n}.txt`, await text(page));
      });
    }
  }
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
