// Shared row runner for the batch walks: one fresh context per row and viewport, PASS only with no failure and no console, page or 4xx/5xx error.
import { writeFileSync } from 'node:fs';
import { launch, openContext, results, mark, since } from './walklib.mjs';
import { checks, applyExpected, SCREENS } from './rowwalk.mjs';

export async function runRows(STEPS, a, { name, title, prep, tsv }) {
  const out = a.out || '.';
  const only = a.only ? String(a.only).split(',') : Object.keys(STEPS);
  const res = results(out, { walk: name, title });
  const browser = await launch();
  if (prep) await prep(browser, a);
  const rows = {};
  for (const id of only) {
    rows[id] = { pass: true, evidence: [] };
    for (const viewport of SCREENS) {
      const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
      const c = checks(); const notes = []; c.note = (n) => notes.push(n);
      const m = mark(log); const row = { id: `${id}_${viewport}`, viewport, title: id };
      try { await STEPS[id](page, a, c); } catch (e) { c.failures.push(`step failed: ${String(e.message).split('\n')[0].slice(0, 220)}`); }
      const seen = applyExpected(since(log, m), []);
      Object.assign(row, seen, { failures: c.failures, notes });
      row.pageUrl = page.url();
      const clean = !c.failures.length && !seen.consoleErrors.length && !seen.pageErrors.length && !seen.badResponses.length;
      row.rag = clean ? 'PASS' : 'FAIL';
      row.shot = `shots/${id}${viewport === 'desktop' ? '' : '_1280'}.png`;
      await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
      console.log(`${row.rag} ${row.id} ${[...c.failures, ...seen.consoleErrors.map((x) => 'console: ' + x), ...seen.pageErrors, ...seen.badResponses.map((x) => 'http: ' + x)].join(' | ').slice(0, 400)} ${notes.join('; ')}`);
      if (!clean) rows[id].pass = false;
      rows[id].evidence.push(`${viewport}: ${clean ? notes.join('; ') || 'ok' : [...c.failures, ...seen.consoleErrors, ...seen.pageErrors, ...seen.badResponses].join(' | ').slice(0, 300)}`);
      res.rows.push(row);
      res.save();
      await context.close();
    }
  }
  await browser.close();
  const clean = (s) => String(s).replace(/[\t\r\n]+/g, ' ');
  writeFileSync(`${out}/${tsv}`, Object.entries(rows).map(([id, r]) => `${id}\t${r.pass ? 'PASS' : 'FAIL'}\t${clean(r.evidence.join(' || '))}`).join('\n') + '\n');
  res.save();
  console.log(name.toUpperCase() + ' ' + Object.entries(rows).map(([id, r]) => `${id}=${r.pass ? 'PASS' : 'FAIL'}`).join(' '));
  return Object.values(rows).every((r) => r.pass);
}

// Review list, one use case ticked, its own row's Build MVP button clicked (the button is per row, REQ-492), then Next until the plan call is made or the Build button shows. Returns { dialog, plans }.
export async function openBuild(page, a) {
  const { UC_SELECT, rowOfUc } = await import('./walkpick.mjs');
  const plans = [];
  page.on('response', async (r) => { if (new URL(r.url()).pathname === '/api/inspire/implement/plan') plans.push(await r.json().catch(() => null)); });
  await page.goto(`${(await import('./walklib.mjs')).APP}/#/review/${a.session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const first = page.getByRole('checkbox', { name: UC_SELECT }).first();
  await first.waitFor({ timeout: 60000 });
  const all = page.getByText(/^Show all \d+/).first(); if (await all.isVisible().catch(() => false)) await all.click();
  const title = a.uc || ((await first.getAttribute('aria-label')) || '').replace(/^Select /, '');
  const cb = page.getByRole('checkbox', { name: `Select ${title}`, exact: true });
  await cb.check().catch(async () => { await cb.evaluate((e) => e.click()); });
  await rowOfUc(page, title).getByRole('button', { name: /Build MVP/ }).first().click({ timeout: 20000 });
  const dialog = page.locator('[role=dialog]').first(); await dialog.waitFor({ timeout: 30000 });
  const buildBtn = dialog.getByRole('button', { name: /^(Re)?build( MVP)?$|^Start build$/i });
  for (let i = 0; i < 6 && !plans.length && !(await buildBtn.count()); i++) {
    const next = dialog.getByRole('button', { name: /^Next/ }).first();
    if (!(await next.count())) break;
    await page.waitForFunction(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Next/.test(x.textContent || '')); return !b || !b.disabled; }, null, { timeout: 120000 }).catch(() => {});
    await next.click().catch(() => {}); await page.waitForTimeout(4000);
  }
  for (let i = 0; i < 30 && !plans.length; i++) await page.waitForTimeout(2000); // the plan is asked on the last step, after its checks
  return { dialog, plans, buildBtn };
}
