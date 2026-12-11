// Shared row()/wizard helpers for the g5 runs walk (A30-A32). Only my own file; walklib.mjs untouched.
import { writeFileSync } from 'node:fs';
import { openContext, settle, results, mark, since, APP } from './walklib.mjs';

export const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
export const text = (page) => page.locator('body').innerText();
export const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };

export function makeRows(out, meta) {
  const res = results(out, meta);
  // One row: fn, settle, screenshot, own log slice, RAG. fn may return { rag, detail, note } (AMBER needs a note).
  async function row(ctx, id, title, fn, opts = {}) {
    const { page, log, viewport, theme } = ctx;
    const m = mark(log); const b0 = ctx.bodies.length;
    const r = { id, title, viewport, theme };
    const t0 = Date.now();
    try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, opts.settle ?? 1000);
    r.shot = `shots/${id}_${viewport}_${theme}.png`;
    await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
    Object.assign(r, since(log, m));
    if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
    r.url = page.url().replace(APP, '');
    r.seconds = Math.round((Date.now() - t0) / 1000);
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
    if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
    res.rows.push(r); res.save();
    note(`${r.rag} ${id} ${viewport}/${theme} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length} ${r.detail || ''}`);
    return r;
  }
  return { res, row };
}

export async function newCtx(browser, viewport, theme) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
  return ctx;
}

export const dumpControls = (page) => page.evaluate(() => [...document.querySelectorAll('button, a, input, select, textarea, [role=tab], [role=checkbox]')].filter((e) => e.offsetParent).map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${e.type || ''}|${(e.getAttribute('aria-label') || e.innerText || e.name || '').trim().replace(/\s+/g, ' ').slice(0, 80)}`));

// Wizard up to the Review step with the given tables (fqns). Ends on [data-wiz-step=review]. Throws on failure.
export async function wizardToReview(ctx, { name, tables, noteFn = note }) {
  const { page } = ctx;
  const next = async () => {
    const b = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000);
    await b.click(); await settle(page, 2500);
  };
  await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
  await page.getByLabel('Business Name', { exact: true }).fill(name);
  await next();
  await page.locator('[data-wiz-path=discover]').click(); await next();
  await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
  await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).click(); await settle(page, 3000);
  for (const sc of [...new Set(tables.map((t) => t.split('.')[1]))]) { await page.getByRole('button', { name: new RegExp(`Expand .*${sc}$`) }).click(); await settle(page, 3000); }
  for (const t of tables) await page.getByRole('checkbox', { name: t, exact: true }).check();
  await settle(page, 3000);
  for (const s of ['tree', 'links', 'filters', 'domains']) {
    await next(); await visible(page.locator(`[data-wiz-step=${s}]`)); noteFn(`wizard at ${s}`);
    if (s === 'tree') { // classifier may leave the walk schema out as technical: move everything excluded back in
      await page.waitForTimeout(8000);
      const out = page.locator('[data-tree-list=out]');
      if (await out.getByRole('button', { name: 'Select all', exact: true }).count()) {
        await out.getByRole('button', { name: 'Select all', exact: true }).click();
        const inc = out.getByRole('button', { name: 'Include selected' });
        if (await inc.count() && await inc.isEnabled()) { await inc.click(); await settle(page, 2000); noteFn('moved excluded tables in'); }
      }
    }
  }
  const b = page.getByRole('button', { name: 'Next', exact: true });
  for (let k = 0; k < 120 && (await b.isDisabled()); k++) await page.waitForTimeout(5000);
  await next(); await visible(page.locator('[data-wiz-step=review]')); await page.waitForTimeout(5000);
}
