// REQ-638: Classify step, Included/Excluded. (a) every excluded item shows its reason; (b) ticking one left-out schema and pressing Include selected moves
// only that schema (the other excluded items stay excluded, the list is not emptied); (c) when nothing is excluded the step says why in one line.
// Usage: --tables catalog.schema.t1,catalog.other.t2 [--business NAME]. Walks the Start wizard to the Classify step and cancels; it never starts a run.
// If the classifier leaves no schema out, the walk leaves two schemas out itself (Exclude selected) so (a) and (b) are still exercised; the row says so.
import { writeFileSync } from 'node:fs';
import { tablesProblem, appCannotReadProblem, scopedGridText, gridRows } from './tablesGuard.mjs';
import { plural } from '../../backend/lib/plural.js';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { fqns, reasonFailures, moveFailures, emptyFailures } from './walk638Verdict.mjs';
import { expandSchemaName, expansions, tickTables, waitNextEnabled } from './walkpick.mjs';

export { fqns, reasonFailures, moveFailures, emptyFailures };

const read = (page, side) => page.locator(`[data-tree-list=${side}] [data-tree-item]`).evaluateAll((es) => es.map((e) => ({
  fqn: e.getAttribute('data-tree-item'), level: e.getAttribute('data-level'), reason: (e.querySelector('[data-tree-reason]')?.textContent || '').trim() })));

async function walkOne(browser, a, viewport, res, out) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx;
  const TABLES = String(a.tables || '').split(',').filter(Boolean);
  const m = mark(log); const r = { id: `REQ-638_${viewport}`, title: 'Classify Included/Excluded: reasons, one move, empty note', viewport, clicks: [], failures: [] };
  const click = async (what, loc) => { await loc.click(); r.clicks.push(what); };
  const next = async (step) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, step); r.clicks.push(`Next (${step})`); await b.click(); await settle(page, 2500); };
  const shot = async (n) => { const p = `shots/REQ-638_${viewport}_${n}.png`; await page.screenshot({ path: `${out}/${p}` }).catch(() => {}); (r.shots ||= []).push(p); };
  const list = (side) => page.locator(`[data-tree-list=${side}]`);
  try {
    if (tablesProblem(TABLES)) throw new Error(tablesProblem(TABLES));
    await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    await click('Get Started', page.getByRole('button', { name: 'Get Started' }).first()); await settle(page, 3000);
    await click('Start New Discovery', page.getByRole('button', { name: 'Start New Discovery' }).first()); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next('start');
    if (await page.locator('[data-wiz-step=path]').count()) { await click('Discover use cases from data', page.locator('[data-wiz-path=discover]')); await next('path'); }
    await click('Let me choose', page.locator('[data-wiz-kind=choose]')); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    const { cats, schemas } = expansions(TABLES);
    for (const c of cats) { await click(`Expand ${c}`, page.getByRole('button', { name: `Expand ${c}`, exact: true })); await settle(page, 3000); }
    for (const s of schemas) { await click(`Expand ${s}`, page.getByRole('button', { name: expandSchemaName(s.split('.')[1]) })); await settle(page, 3000); }
    await tickTables(page, TABLES, a.unreadable); r.clicks.push(`ticked ${TABLES.length} tables`); await settle(page, 3000);
    await next('data'); await page.locator('[data-wiz-step=tree]').first().waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('[data-tree-totals]').waitFor({ state: 'visible', timeout: 240000 }); await page.waitForTimeout(2000);
    r.totals = (await page.locator('[data-tree-totals]').innerText()).trim();
    let outNow = await read(page, 'out');
    r.classifierExcluded = fqns(outNow);
    await shot('classified');
    // Make sure two schemas are left out, so one can be clicked while another must stay.
    const schemaOut = () => outNow.filter((i) => i.level === 'schema');
    if (schemaOut().length < 2) {
      const inNow = (await read(page, 'in')).filter((i) => i.level === 'schema' && !outNow.some((o) => o.fqn === i.fqn));
      const need = 2 - schemaOut().length;
      if (inNow.length < need) throw new Error(`cannot leave two schemas out: only ${plural(inNow.length, 'schema')} in Included`);
      for (const i of inNow.slice(0, need)) await list('in').locator(`[data-tree-item="${i.fqn}"]`).getByRole('checkbox').check();
      await click(`Exclude selected (${inNow.slice(0, need).map((i) => i.fqn).join(', ')})`, list('in').getByRole('button', { name: 'Exclude selected', exact: true }));
      await page.waitForTimeout(1000); outNow = await read(page, 'out'); r.walkLeftOut = inNow.slice(0, need).map((i) => i.fqn);
    }
    r.failures.push(...reasonFailures(outNow));
    r.reasons = outNow.map((i) => `${i.fqn}: ${i.reason}`).slice(0, 12);
    await shot('excluded_reasons');
    // Click one left-out schema.
    const target = schemaOut()[0].fqn;
    const before = fqns(outNow);
    await list('out').locator(`[data-tree-item="${target}"]`).getByRole('checkbox').check();
    await click(`tick Excluded ${target}`, list('out').getByRole('button', { name: 'Include selected', exact: true }));
    await page.waitForTimeout(1000);
    const after = fqns(await read(page, 'out'));
    r.moved = target; r.outBefore = before.length; r.outAfter = after.length;
    r.failures.push(...moveFailures(before, after, target));
    if (!(await read(page, 'in')).some((i) => i.fqn === target)) r.failures.push(`${target} is not in Included after the move`);
    await shot('one_moved');
    // Move everything back: nothing excluded must say why in one line.
    await list('out').getByRole('button', { name: 'Select all', exact: true }).click();
    const inc = list('out').getByRole('button', { name: 'Include selected', exact: true });
    if (await inc.isEnabled()) { await inc.click(); r.clicks.push('Select all + Include selected in Excluded'); }
    await page.waitForTimeout(1000);
    const empty = page.locator('[data-tree-out-empty]');
    r.emptyText = (await empty.count()) ? (await empty.innerText()).trim() : '';
    r.failures.push(...emptyFailures(r.emptyText));
    await shot('nothing_excluded');
    await page.getByRole('button', { name: 'Cancel' }).click().catch(() => {});
  } catch (e) {
    r.error = String(e.message).split('\n')[0].slice(0, 300);
    await shot('error');
    writeFileSync(`${out}/fail_REQ-638_${viewport}.txt`, `${r.error}\n${(await page.locator('body').innerText().catch(() => '')).slice(0, 3000)}`);
  }
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = !r.error && !r.failures.length && !dirty ? 'PASS' : 'FAIL';
  res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} moved=${r.moved} out ${r.outBefore}->${r.outAfter} fail=${JSON.stringify(r.failures)} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  await ctx.context.close();
}

if (process.argv[1] && process.argv[1].endsWith('walk638.mjs')) {
  const a = args(); const out = a.out;
  const res = results(out, { walk: 'walk638', title: 'REQ-638' });
  const browser = await launch();
  for (const vp of ['desktop', 'laptop']) await walkOne(browser, a, vp, res, out);
  await browser.close(); res.save();
  process.exit(res.rows.every((r) => r.rag === 'PASS') ? 0 : 1);
}
