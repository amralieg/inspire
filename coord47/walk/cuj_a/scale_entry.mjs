// g7: 5K-table entry points on WS-DEPLOYWALK's inspire_kinds_rc7.c47_walk_scale_s000..s099. --cuj A41 (Find path) | A42 (Choose path). Never launches a run.
import { setupWalk, stepper, openStartWizard, text, visible, note, settle, APP, ALL_CELLS } from './g7_lib.mjs';

const W = await setupWalk('scale_entry');
const { a, row, cellLoop, finish, elapsed } = W;
const cuj = a.cuj;
const CAT = 'inspire_kinds_rc7';
const SKIP_AFTER = 2700;
const first = (ctx) => ctx.viewport === 'desktop' && ctx.theme === 'light';
const notRun = (ctx, id, why) => { W.res.rows.push({ id, viewport: ctx.viewport, theme: ctx.theme, rag: 'NOT-RUN', error: why, consoleErrors: [], pageErrors: [], badResponses: [] }); W.saveMeta(); };
// Time one UI action: click, then the next frame after the main thread frees. Returns ms.
const timed = async (page, fn) => {
  const t = Date.now(); await fn();
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))));
  return Date.now() - t;
};
const num = (s) => Number(String(s).replace(/,/g, ''));

async function toData(ctx, name) {
  const { page } = ctx; const { next } = stepper(page);
  await openStartWizard(page, name);
  await next();
  await page.locator('[data-wiz-path=discover]').click(); await next();
  await visible(page.locator('[data-wiz-step=data]'));
}

async function a41(ctx) {
  const { page } = ctx; const { next, nextBtn } = stepper(page);
  await row(ctx, 'A41_REQ-803_counts', 'Find path: whole-Unity-Catalog counts appear (time to first count)', async () => {
    await toData(ctx, 'c47a_A41');
    const t0 = Date.now();
    await visible(page.locator('[data-wiz-scope-counts]'), 300000);
    const s = Math.round((Date.now() - t0) / 1000);
    const c = (await page.locator('[data-wiz-scope-counts]').innerText()).replace(/\s+/g, ' ');
    return { detail: `countsAfter=${s}s text="${c}"`, rag: s <= 120 ? 'PASS' : 'AMBER', cause: s <= 120 ? undefined : `counts took ${s} s (budget 120 s)` };
  });
  await row(ctx, 'A41_REQ-793_scope', `Find path: choose only ${CAT}; count the 100 scale schemas x 50 tables`, async () => {
    await page.getByText('Choose catalogs', { exact: true }).click(); await visible(page.locator('[data-wiz-scope-advanced]'));
    await page.getByRole('button', { name: 'Clear all', exact: true }).click();
    await page.locator(`[data-wiz-scope-catalog="${CAT}"] input`).check(); await settle(page, 1500);
    const c = (await page.locator('[data-wiz-scope-counts]').innerText()).replace(/\s+/g, ' ');
    const m = /([\d,]+) tables?/.exec(c);
    const tables = m ? num(m[1]) : -1;
    return { detail: `text="${c}" tables=${tables}`, rag: tables >= 5000 ? 'PASS' : 'FAIL', error: tables >= 5000 ? undefined : `expected >= 5000 tables in ${CAT} (100 schemas x 50 + c47_walk), counts say ${tables}` };
  });
  if (!first(ctx)) return;
  const state = {};
  await row(ctx, 'A41_REQ-582_classify', 'Classify 5K: no hang, progress shown, Next not locked by "items left"', async () => {
    await next(); await visible(page.locator('[data-wiz-step=tree]'));
    const t0 = Date.now(); const seen = [];
    while (Date.now() - t0 < 1500000) {
      const t = (await text(page)).replace(/\s+/g, ' ');
      const left = /Classifying the rest: ([\d,]+)/.exec(t);
      const tag = left ? `left=${left[1]}` : (/takes a minute/i.test(t) ? 'takesAMinute' : 'other');
      if (seen[seen.length - 1] !== tag) seen.push(`${Math.round((Date.now() - t0) / 1000)}s:${tag}`);
      const dis = await nextBtn.isDisabled();
      if (!dis && !left) break;
      if (!dis && left && !state.nextOpenWhileLeft) state.nextOpenWhileLeft = Math.round((Date.now() - t0) / 1000);
      await page.waitForTimeout(5000);
    }
    state.classifySeconds = Math.round((Date.now() - t0) / 1000);
    const dis = await nextBtn.isDisabled();
    const totals = await page.locator('[data-tree-totals]').first().innerText().catch(() => '');
    return { detail: `classifyAfter=${state.classifySeconds}s nextDisabledAtEnd=${dis} nextOpenWhileItemsLeft=${state.nextOpenWhileLeft ?? 'never'} progress=[${seen.slice(0, 12).join(' > ')}] totals="${totals.replace(/\s+/g, ' ').slice(0, 150)}"`,
      rag: dis ? 'FAIL' : 'PASS', error: dis ? `Next still disabled after ${state.classifySeconds} s` : undefined };
  }, { settle: 2000 });
  await row(ctx, 'A41_REQ-803_selectall', 'Classify 5K: Select all and Deselect all do not freeze (measured)', async () => {
    const sa = page.getByRole('button', { name: 'Select all', exact: true }).first();
    const da = page.getByRole('button', { name: 'Deselect all', exact: true }).first();
    const out = [];
    if (await da.count()) out.push(`deselectAll=${await timed(page, () => da.click())}ms`);
    if (await sa.count()) out.push(`selectAll=${await timed(page, () => sa.click())}ms`);
    const ms = Math.max(...out.map((x) => Number(/=(\d+)ms/.exec(x)[1])), 0);
    return { detail: out.length ? `${out.join(' ')} items in list=${await page.locator('[data-tree-item]').count()}` : 'no Select all / Deselect all buttons found', rag: !out.length ? 'AMBER' : ms > 30000 ? 'FAIL' : ms > 5000 ? 'AMBER' : 'PASS', cause: ms > 5000 ? `UI blocked ${ms} ms` : undefined };
  });
  await row(ctx, 'A41_REQ-791_links', 'Links on 5K: no 502 at the 300 s gateway, no hang (stop here; never Start)', async () => {
    await nextBtn.click().catch(() => {}); await settle(page, 3000);
    await visible(page.locator('[data-wiz-step=links]'), 60000);
    const t0 = Date.now();
    while (Date.now() - t0 < 900000 && (await nextBtn.isDisabled())) await page.waitForTimeout(5000);
    const s = Math.round((Date.now() - t0) / 1000);
    const dis = await nextBtn.isDisabled();
    return { detail: `linksAfter=${s}s nextDisabled=${dis} text="${(await text(page)).replace(/\s+/g, ' ').slice(0, 200)}"`, rag: dis ? 'FAIL' : 'PASS', error: dis ? `Links did not finish in ${s} s` : undefined };
  }, { settle: 2000 });
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
}

async function a42(ctx) {
  const { page } = ctx;
  const grid = page.locator('[data-catalog-grid]');
  await row(ctx, 'A42_REQ-644_catalogs', 'Choose path: catalog grid loads once, locked-catalogs toggle', async () => {
    await toData(ctx, 'c47a_A42');
    const t0 = Date.now();
    await page.locator('[data-wiz-kind=choose]').click(); await visible(grid, 120000);
    const s = Math.round((Date.now() - t0) / 1000);
    const rows = await page.locator('[data-grid-row]').count();
    const states = await page.locator('[data-grid-row]').evaluateAll((l) => l.map((x) => x.getAttribute('data-grid-state')));
    const lock = (await page.locator('[data-grid-locked-toggle]').allInnerTexts()).join(' ');
    return { detail: `gridAfter=${s}s catalogRows=${rows} states=${[...new Set(states)].join(',')} lockedToggle="${lock}"`, rag: s <= 60 ? 'PASS' : 'AMBER', cause: s > 60 ? `grid took ${s} s` : undefined };
  });
  await row(ctx, 'A42_REQ-370_schemas', `Choose path: expand ${CAT}, schemas load lazily`, async () => {
    const t0 = Date.now();
    await page.getByRole('button', { name: `Expand ${CAT}`, exact: true }).click();
    await page.locator(`[data-grid-row="${CAT}.c47_walk_scale_s099"]`).waitFor({ timeout: 120000 }).catch(() => {});
    const s = Math.round((Date.now() - t0) / 1000);
    const n = await page.locator(`[data-grid-row^="${CAT}.c47_walk_scale_s"]`).count();
    return { detail: `schemasAfter=${s}s scaleSchemasListed=${n}`, rag: n === 100 ? 'PASS' : 'FAIL', error: n === 100 ? undefined : `expected 100 scale schemas, listed ${n}` };
  });
  await row(ctx, 'A42_REQ-803_tables', 'Choose path: expand one scale schema, 50 tables', async () => {
    const t0 = Date.now();
    await page.getByRole('button', { name: `Expand ${CAT}.c47_walk_scale_s000`, exact: true }).click();
    await page.locator(`[data-grid-row^="${CAT}.c47_walk_scale_s000."]`).first().waitFor({ timeout: 120000 }).catch(() => {});
    const s = Math.round((Date.now() - t0) / 1000);
    const n = await page.locator(`[data-grid-row^="${CAT}.c47_walk_scale_s000."]`).count();
    return { detail: `tablesAfter=${s}s tablesListed=${n}`, rag: n === 50 ? 'PASS' : 'FAIL', error: n === 50 ? undefined : `expected 50 tables, listed ${n}` };
  });
  await row(ctx, 'A42_REQ-803_tickschema', 'Choose path: tick one schema -> "holds 50 tables", warning above 10, no 40-table dead search', async () => {
    const ms = await timed(page, () => page.getByRole('checkbox', { name: `${CAT}.c47_walk_scale_s000`, exact: true }).check());
    await settle(page, 1500);
    const sel = async () => (await page.locator('[data-wiz-selection]').innerText().catch(() => '')).replace(/\s+/g, ' ');
    const t0 = Date.now(); let s = await sel();
    while (!/50 tables you can read/.test(s) && Date.now() - t0 < 90000) { await page.waitForTimeout(2000); s = await sel(); }
    const countAfter = Math.round((Date.now() - t0) / 1000);
    const dead = /reads up to 40 tables/i.test(await text(page));
    const ok = /50 tables you can read/.test(s) && /likely take longer/.test(s) && !dead;
    return { detail: `tickMs=${ms} countAfter=${countAfter}s selectionBar="${s.slice(0, 220)}" dead40Search=${dead}`, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : `selection bar after ${countAfter}s: "${s.slice(0, 160)}" dead40=${dead}` };
  });
  await row(ctx, 'A42_REQ-803_selectall', `Choose path: tick the whole ${CAT} catalog (>5,000 tables); UI stays responsive (measured)`, async () => {
    const box = page.getByRole('checkbox', { name: CAT, exact: true });
    const on = await timed(page, () => box.check());
    await settle(page, 2500);
    const t1 = Date.now(); let counts = '';
    while (!/tables you can read/.test(counts) && Date.now() - t1 < 90000) { await page.waitForTimeout(2000); counts = (await page.locator('[data-wiz-selection]').innerText().catch(() => '')).replace(/\s+/g, ' '); }
    const off = await timed(page, () => box.uncheck());
    const after = (await page.locator('[data-wiz-selection-counts]').innerText().catch(() => '')).replace(/\s+/g, ' ');
    const worst = Math.max(on, off);
    return { detail: `tickMs=${on} untickMs=${off} countAfter=${Math.round((Date.now() - t1) / 1000)}s counts="${counts}" afterUntick="${after}"`, rag: worst > 30000 ? 'FAIL' : worst > 5000 ? 'AMBER' : 'PASS', cause: worst > 5000 ? `UI blocked ${worst} ms (PASS <= 5 s, AMBER <= 30 s)` : undefined };
  });
  await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
}

const flow = { A41: a41, A42: a42 }[cuj];
if (!flow) throw new Error(`unknown --cuj ${cuj}`);
await cellLoop(ALL_CELLS, async (ctx) => {
  if (elapsed() > SKIP_AFTER && !first(ctx)) { notRun(ctx, `${cuj}_cell`, `skipped: ${elapsed()} s of the job budget used before this cell`); return; }
  await flow(ctx);
});
await finish();
