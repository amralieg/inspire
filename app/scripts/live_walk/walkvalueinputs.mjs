// REQ-476 live walk: open Calculate value on a use case, step through every page and walk every number input (hours_saved and each other value input): one row, one screenshot per input.
// A row types a new figure into the input, checks it is kept and that no error alert shows. Nothing is saved (the dialog is closed with Escape).
// Usage: --session <run id> [--uc <use case title>] [--viewport desktop|laptop]. Pure helpers are exported for a node test.
import { UC_SELECT } from './walkpick.mjs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

export const slug = (s) => String(s || 'input').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 40);
// REQ-476: one hours_saved input; no "before/after hours" pair and no "starting figure" wording may come back.
export const HOURS_BAD = /hours before|hours after|starting figure/i;
// REQ-476: the story page keeps its numbers in a closed <details>; its inputs exist but are hidden, so fill times out. Open every closed fold in the dialog before reading inputs.
export const CLOSED_FOLD = 'details:not([open]) > summary';
export async function openFolds(dlg) {
  const closed = dlg.locator(CLOSED_FOLD); let n = await closed.count();
  for (let i = 0; i < n && i < 10; i++) await closed.first().click().catch(() => {});
  return n;
}
export const isHoursSaved = (label) => /hours saved/i.test(label);
// REQ-476: hours_saved belongs to the time_saved driver only. With --expect-hours (a use case that has that driver) exactly one input is required; otherwise none may appear twice and none is required.
export const hoursRowFailures = (hs, expectHours) => (expectHours ? hs.length === 1 : hs.length <= 1) ? [] : [`hours-saved inputs found: ${hs.length} ${JSON.stringify(hs)}${expectHours ? ' (expected exactly 1)' : ' (expected at most 1)'}`];
// REQ-476: what Playwright checks before fill (visible, enabled, editable, stable, not covered), as one log line.
export const actionLine = (f) => `actionability: visible=${f.visible} enabled=${f.enabled} editable=${f.editable} readOnly=${f.readOnly} box=${f.box ? `${Math.round(f.box.width)}x${Math.round(f.box.height)}@${Math.round(f.box.x)},${Math.round(f.box.y)}` : 'none'} covered_by=${f.coveredBy || 'nothing'}`;
export async function actionFacts(el) {
  const f = await el.evaluate((e) => { const r = e.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); const cs = getComputedStyle(e);
    return { readOnly: e.readOnly, enabled: !e.disabled, coveredBy: top && top !== e && !e.contains(top) ? `${top.tagName.toLowerCase()}${top.id ? '#' + top.id : ''}.${String(top.className).slice(0, 60)}` : '', cssVisible: cs.visibility !== 'hidden' && cs.display !== 'none' && cs.opacity !== '0', pe: cs.pointerEvents }; }).catch(() => ({}));
  return { ...f, visible: await el.isVisible().catch(() => false), editable: await el.isEditable().catch(() => false), box: await el.boundingBox().catch(() => null) };
}
export const rowId = (label, seen) => { let id = `VI_${slug(label)}`; let n = 1; while (seen.has(id)) id = `VI_${slug(label)}_${++n}`; seen.add(id); return id; };

async function run() {
  const { args, launch, openContext, settle, results, mark, since, APP } = await import('./walklib.mjs'); // lazy: the pure helpers above load without playwright
  const a = args(); const out = a.out; const session = a.session;
  if (!session) throw new Error('--session required');
  const res = results(out, { walk: 'walkvalueinputs', session });
  const browser = await launch();
  let red = 0;
  for (const viewport of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
    const ctx = await openContext(browser, { viewport, theme: 'light' });
    const { page, log } = ctx; const dlg = page.locator('[role=dialog]'); const seen = new Set(); const done = new Set();
    const push = (r) => { r.viewport = viewport; r.rag = r.failures.length || r.consoleErrors?.length || r.pageErrors?.length || r.badResponses?.length ? 'FAIL' : 'PASS'; if (r.rag !== 'PASS') red++; res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} ${viewport} ${r.failures.join(' | ')}`); };
    let m = mark(log);
    const open = { id: 'VI00_open', title: 'Calculate value dialog opens', failures: [] };
    try {
      await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
      const calc = page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first();
      await calc.click(); await dlg.first().waitFor({ state: 'visible', timeout: 20000 });
      const rc = dlg.getByRole('button', { name: /^Recalculate$/ });
      if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    } catch (e) { open.failures.push(String(e.message).split('\n')[0].slice(0, 250)); }
    await settle(page, 1000);
    open.shot = `shots/${open.id}_${viewport}.png`; await page.screenshot({ path: `${out}/${open.shot}` }).catch(() => {});
    Object.assign(open, since(log, m)); push(open);
    if (open.rag !== 'PASS') { await ctx.context.close(); continue; }
    for (let step = 0; step < 14; step++) {
      await page.waitForTimeout(1500);
      await openFolds(dlg);
      const inputs = dlg.locator('input[type=number]');
      const n = await inputs.count();
      for (let i = 0; i < n; i++) {
        const el = inputs.nth(i);
        const label = (await el.getAttribute('aria-label')) || (await el.evaluate((e) => (e.labels?.[0]?.innerText || e.closest('label')?.innerText || '')).catch(() => '')) || `input ${i + 1}`;
        const key = label.trim();
        if (done.has(key)) continue; done.add(key);
        const r = { id: rowId(label, seen), title: `Value input: ${key}`, failures: [], label: key };
        m = mark(log);
        try {
          if (HOURS_BAD.test(key)) r.failures.push(`forbidden wording in input label: ${key}`);
          await el.scrollIntoViewIfNeeded();
          if (await el.isEditable().catch(() => false)) {
            const line = actionLine(await actionFacts(el)); console.log(`${rowId(label, new Set())} ${viewport} ${line}`); r.actionability = line;
            try { await el.fill('7', { timeout: 20000 }); } catch (e) { r.failures.push(`${String(e.message).split('\n')[0].slice(0, 150)} | ${line} | after: ${actionLine(await actionFacts(el))}`); throw new Error('fill failed'); }
            await el.blur(); await page.waitForTimeout(800);
            if ((await el.inputValue()) !== '7') r.failures.push(`typed 7, input shows ${await el.inputValue()}`);
          } else r.note = 'read-only on this page';
          if (await dlg.locator('[role=alert]').count()) r.failures.push(`error alert: ${(await dlg.locator('[role=alert]').first().innerText()).slice(0, 150)}`);
        } catch (e) { r.failures.push(String(e.message).split('\n')[0].slice(0, 250)); }
        r.shot = `shots/${r.id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
        Object.assign(r, since(log, m)); push(r);
      }
      if ((await dlg.innerText().catch(() => '')).match(HOURS_BAD)) { const w = { id: `VI_wording_step${step}`, title: 'No "hours before/after" or "starting figure" wording', failures: [`dialog text matches ${HOURS_BAD}`], consoleErrors: [], pageErrors: [], badResponses: [] }; push(w); }
      const next = dlg.getByRole('button', { name: /^Next/ });
      if (!(await next.count())) break;
      for (let w = 0; w < 40 && (await next.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      await next.first().click().catch(() => {});
    }
    const hs = [...done].filter(isHoursSaved);
    const sum = { id: 'VI99_hours_saved_once', title: 'One hours_saved input in the dialog (exactly one with --expect-hours)', failures: hoursRowFailures(hs, a['expect-hours'] || a.expectHours), consoleErrors: [], pageErrors: [], badResponses: [] };
    await page.screenshot({ path: `${out}/shots/${sum.id}_${viewport}.png` }).catch(() => {}); sum.shot = `shots/${sum.id}_${viewport}.png`; push(sum);
    await page.keyboard.press('Escape').catch(() => {});
    await ctx.context.close();
  }
  await browser.close(); res.save(); process.exit(red ? 1 : 0);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run();
