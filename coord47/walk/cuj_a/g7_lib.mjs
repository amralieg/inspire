// g7 (match / scale_entry) shared harness: row() with per-row log slice + screenshot + control dump, 6-cell loop, wizard stepper.
import { writeFileSync, mkdirSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

export { args, settle, APP };
export const text = (page) => page.locator('body').innerText();
export const visible = async (loc, ms = 20000) => { await loc.first().waitFor({ state: 'visible', timeout: ms }); };
export const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const ALL_CELLS = Object.keys(VIEWPORTS).flatMap((v) => THEMES.map((t) => [v, t])).filter(([v, t]) => !args().cell || args().cell.split(',').includes(`${v}/${t}`)); // --cell phone/dark reruns one cell

export async function setupWalk(walk) {
  const a = args();
  const out = a.out;
  const res = results(out, { walk, cuj: a.cuj });
  mkdirSync(`${out}/dumps`, { recursive: true });
  const browser = await launch();
  const meta = {};
  const saveMeta = () => { res.meta = meta; res.save(); };
  const t0 = Date.now();
  const elapsed = () => Math.round((Date.now() - t0) / 1000);

  // One row: fn runs, settle, screenshot, own log slice, RAG. fn may return { rag, detail, ... }; any console/page/4xx-5xx makes it FAIL, never filtered.
  async function row(ctx, id, title, fn, opts = {}) {
    const { page, log, viewport, theme } = ctx;
    const m = mark(log);
    const b0 = ctx.bodies.length;
    const r = { id, title, viewport, theme };
    const s0 = Date.now();
    try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).replace(/\s+/g, ' ').slice(0, 600); }
    await settle(page, opts.settle ?? 1000);
    r.shot = `shots/${id}_${viewport}_${theme}.png`;
    await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
    try {
      const d = await page.evaluate(() => [...document.querySelectorAll('button, a, input, select, textarea, [role=tab], [data-wiz-step], [data-match-box], [data-match-status]')].filter((e) => e.offsetParent !== null || e.tagName === 'INPUT')
        .map((e) => `${e.tagName}|${e.disabled ? 'DIS' : ''}|${e.type || ''}|${[...e.attributes].filter((x) => x.name.startsWith('data-')).map((x) => `${x.name}=${x.value}`).join(' ')}|${(e.getAttribute('aria-label') || e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 80)}`).slice(0, 150));
      writeFileSync(`${out}/dumps/${id}_${viewport}_${theme}.txt`, `${page.url().replace(APP, '')}\n${d.join('\n')}\n---\n${(await text(page)).slice(0, 3000)}`);
    } catch (e) { /* page may have navigated */ }
    Object.assign(r, since(log, m));
    if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
    r.url = page.url().replace(APP, '');
    r.seconds = Math.round((Date.now() - s0) / 1000);
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = r.error ? (r.rag === 'NOT-RUN' || r.rag === 'AMBER' ? r.rag : 'FAIL') : dirty ? 'FAIL' : (r.rag || 'PASS');
    if (dirty && r.rag === 'FAIL') r.cause = r.cause || 'product: console/4xx-5xx in this row';
    if (r.error && !r.cause) r.cause = 'harness-or-product: see error/shot';
    res.rows.push(r); saveMeta();
    note(`${r.rag} ${id} ${viewport}/${theme} ${r.error ? 'err=' + r.error : ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length} ${r.detail || ''}`.slice(0, 400));
    return r;
  }

  const cellLoop = async (cells, fn) => {
    for (const [viewport, theme] of cells) {
      const ctx = await openContext(browser, { viewport, theme });
      ctx.bodies = [];
      ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 500)}`); });
      try { await fn(ctx); } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
      await ctx.context.close();
    }
  };

  const finish = async () => {
    saveMeta(); await browser.close();
    const bad = res.rows.filter((r) => r.rag === 'FAIL').length;
    console.log(`ROWS ${res.rows.length} FAIL ${bad} AMBER ${res.rows.filter((r) => r.rag === 'AMBER').length} NOT-RUN ${res.rows.filter((r) => r.rag === 'NOT-RUN').length}`);
    process.exit(0); // always 0: a non-zero exit makes the job retry and overwrite the results; the rows carry the verdict
  };
  return { a, out, res, browser, meta, saveMeta, row, cellLoop, finish, elapsed };
}

// Wizard stepper. Next waits (up to waitMs) for the button to enable (grouping can take minutes).
export function stepper(page, a = {}) {
  const nextBtn = page.getByRole('button', { name: 'Next', exact: true });
  const next = async (waitMs = 600000) => {
    const end = Date.now() + waitMs;
    while (Date.now() < end && (await nextBtn.isDisabled())) await page.waitForTimeout(3000);
    if (await nextBtn.isDisabled()) throw new Error(`Next still disabled after ${Math.round(waitMs / 1000)} s`);
    await nextBtn.click(); await settle(page, 2000);
  };
  return { next, nextBtn };
}

export async function openStartWizard(page, businessName) {
  await page.goto(APP + '/#/start', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
  if (businessName) await page.getByLabel('Business Name', { exact: true }).fill(businessName);
  await visible(page.locator('[data-wiz-step=start]'));
}

// Choose-path table picks: expand catalog, schema, tick the named tables.
export async function pickTables(page, tables) {
  await page.locator('[data-wiz-kind=choose]').click().catch(() => {}); await settle(page, 2500);
  await page.getByRole('button', { name: 'Expand inspire_kinds_rc7', exact: true }).click({ timeout: 180000 }); await settle(page, 3000);
  await page.getByRole('button', { name: /Expand .*c47_walk$/ }).click({ timeout: 120000 }); await settle(page, 3000);
  for (const t of tables) await page.getByRole('checkbox', { name: t, exact: true }).check({ timeout: 120000 });
  await settle(page, 2500);
}
