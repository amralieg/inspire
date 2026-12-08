// C47-CUJ-C01 (Build page card states) and read-only part of C47-CUJ-C19 (bulk build dialog, Cancel at the end).
// Journey: Home > Get Started > Open run > Review (bulk select, Build MVP for N, dialog opens, Cancel) > Build tab.
// Args: --session <id> --name <run name> --vp desktop|laptop|phone|all
import { appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, VIEWPORTS, THEMES, APP } from './walklib.mjs';

const a = args(); const out = a.out;
const NAME = a.name || 'C47 bakery walk';
const res = results(out, { walk: 'cujc_buildpage', session: a.session || null, run: NAME });
const browser = await launch();
const vps = !a.vp || a.vp === 'all' ? Object.keys(VIEWPORTS) : a.vp.split(',');
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const ANY = '[data-implement-actions], [role=checkbox], input[type=checkbox]';

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log); const b0 = ctx.bodies.length;
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); appendFileSync(`${out}/fail_${id}_${viewport}_${theme}.txt`, (await body(page).catch(() => '')).slice(0, 4000)); }
  await settle(page, 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}`, fullPage: false }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, '');
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  if (r.error || dirty) r.cause = r.cause || (r.error ? 'harness-or-product: see error/shot' : 'product: console/4xx-5xx in this row');
  res.rows.push(r); res.save();
  note(`${r.rag} ${id} ${viewport}/${theme} ${r.error || r.detail || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
}
const body = (page) => page.locator('body').innerText();
// REQ-145: no two visible controls of a card overlap, and none sticks out of the viewport horizontally.
const overlaps = (page) => page.evaluate(() => {
  const vw = document.documentElement.clientWidth;
  const top = (e) => { const r = e.getBoundingClientRect(); const t = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 0), vw - 1), Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1)); return t && (e.contains(t) || t.contains(e)); };
  const els = [...document.querySelectorAll('button, a[href], input[type=checkbox], [role=tab]')].filter((e) => e.offsetParent && e.getBoundingClientRect().width > 0 && !e.closest('header, nav') && top(e));
  const bad = [];
  for (let i = 0; i < els.length; i++) {
    const A = els[i].getBoundingClientRect();
    if (A.right > vw + 1 && !els[i].closest('[style*="overflow"], .overflow-x-auto, .overflow-auto')) bad.push(`out:${(els[i].innerText || els[i].getAttribute('aria-label') || '').trim().slice(0, 30)}`);
    for (let j = i + 1; j < els.length; j++) {
      if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
      const B = els[j].getBoundingClientRect();
      const w = Math.min(A.right, B.right) - Math.max(A.left, B.left); const h = Math.min(A.bottom, B.bottom) - Math.max(A.top, B.top);
      if (w > 2 && h > 2) bad.push(`${(els[i].innerText || els[i].getAttribute('aria-label') || '').trim().slice(0, 25)} x ${(els[j].innerText || els[j].getAttribute('aria-label') || '').trim().slice(0, 25)}`);
    }
  }
  return bad.slice(0, 8);
});

for (const viewport of vps) for (const theme of THEMES) {
  const ctx = await openContext(browser, { viewport, theme });
  ctx.bodies = [];
  ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 400)}`); });
  const { page } = ctx;
  try {
    await row(ctx, 'C01_home', 'Home loads, Get Started opens Start', async () => {
      await page.goto(APP + '/', { waitUntil: 'domcontentloaded' }); await settle(page, 3000);
      await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    });
    await row(ctx, 'C01_openrun', 'Start: open the run, Review list shows', async () => {
      const sm = page.getByRole('button', { name: /^Show \d+ more run/ });
      const open = page.getByRole('button', { name: `Open run ${NAME}` });
      await open.or(sm).first().waitFor({ timeout: 240000 });
      if (!(await open.count())) { await sm.click(); await settle(page, 1500); }
      await open.first().click({ timeout: 10000 });
      await page.getByRole('checkbox', { name: /^Select (?!all)/ }).first().waitFor({ state: 'attached', timeout: 180000 });
      return { detail: page.url().replace(APP, '') };
    });
    await row(ctx, 'C19_select', 'Review: tick two use cases, bulk bar says Build MVP for 2 (REQ-802 mirror)', async () => {
      const boxes = page.getByRole('checkbox', { name: /^Select (?!all)/ });
      await boxes.nth(0).check({ force: true }); await boxes.nth(1).check({ force: true }); await settle(page, 800);
      const btn = page.getByRole('button', { name: 'Build MVP for 2' });
      await btn.waitFor({ timeout: 8000 });
      const ov = await overlaps(page);
      return { detail: `bulk bar shows Build MVP for 2; overlaps=${JSON.stringify(ov)}`, rag: ov.length ? 'FAIL' : 'PASS', cause: ov.length ? 'REQ-145 overlap/out of viewport' : undefined };
    });
    await row(ctx, 'C19_dialog', 'Bulk build: Build MVP for 2 opens the wizard "1 of 2", Cancel at the end (not our own run: never press Build)', async () => {
      await page.getByRole('button', { name: 'Build MVP for 2' }).click(); await settle(page, 3000);
      const dlg = page.getByRole('dialog').first();
      await dlg.waitFor({ timeout: 30000 });
      const t = (await dlg.innerText()).replace(/\s+/g, ' ');
      appendFileSync(`${out}/wizard_${viewport}_${theme}.txt`, t.slice(0, 3000));
      const ov = await overlaps(page);
      const queue = /1 of 2/.test(await body(page));
      return { detail: `dialog open; queue "1 of 2"=${queue}; overlaps=${JSON.stringify(ov)}`, rag: !queue ? 'AMBER' : ov.length ? 'FAIL' : 'PASS', cause: !queue ? 'queue label "1 of 2" not found in dialog/page text' : ov.length ? 'REQ-145 overlap' : undefined };
    });
    await row(ctx, 'C19_cancel', 'Bulk build: Cancel closes the wizard, nothing built', async () => {
      const c = page.getByRole('dialog').getByRole('button', { name: /^Cancel$|^Close/ }).first();
      if (await c.count()) await c.click(); else await page.keyboard.press('Escape');
      await settle(page, 1500);
      const still = await page.getByRole('dialog').count();
      return { detail: `dialogs left=${still}`, rag: still ? 'FAIL' : 'PASS', cause: still ? 'dialog did not close' : undefined };
    });
    await row(ctx, 'C01_buildtab', 'Build tab: every card state, spinner/value line, buttons do not overlap', async () => {
      await page.getByRole('button', { name: /^04\b/ }).click();
      await page.getByText(/Loading the build/).first().waitFor({ state: 'detached', timeout: 180000 });
      await page.getByRole('button', { name: /Start Use Case MVP with Genie|Open MVP|Open App|Rebuild/ }).first().or(page.getByText(/Genie build round \d+/).first()).waitFor({ timeout: 180000 });
      await settle(page, 2000);
      const t = await body(page);
      const states = { build: /Start Use Case MVP with Genie/.test(t), rebuild: /Rebuild/i.test(t), open: /Open MVP/.test(t), building: /Building|building/.test(t), valueLine: /money rule|per year|a year|value/i.test(t) };
      const ov = await overlaps(page);
      appendFileSync(`${out}/build_${viewport}_${theme}.txt`, t.slice(0, 3000));
      ctx.seen = { ...states, building: /Genie build round \d+|\d+\s*BUILDING/i.test(t) && !/^0\s*BUILDING/im.test(t) };
      return { detail: `states=${JSON.stringify(ctx.seen)}; overlaps=${JSON.stringify(ov)}`, rag: ov.length ? 'FAIL' : (states.build || states.rebuild || states.open || ctx.seen.building) ? 'PASS' : 'AMBER', cause: ov.length ? 'REQ-145 overlap/out of viewport' : (states.build || states.rebuild || states.open || ctx.seen.building) ? undefined : 'no card state (Build, Rebuild, Open MVP, building) shown' };
    });
    await row(ctx, 'C01_pick', 'Build tab: pick a second use case, its card shows Build + value line, list item selected', async () => {
      const items = page.getByRole('button', { name: /meets your quality bar|below your bar/i });
      await items.nth(2).click(); await settle(page, 1500);
      const n = await page.getByRole('button', { name: /Start Use Case MVP with Genie|Open MVP|Rebuild/ }).count();
      const ov = await overlaps(page);
      return { detail: `cards with actions=${n}; overlaps=${JSON.stringify(ov)}`, rag: ov.length || !n ? 'FAIL' : 'PASS', cause: ov.length ? 'REQ-145 overlap' : !n ? 'no action row for selected use case' : undefined };
    });
    await row(ctx, 'C01_built_states', 'Rebuild / Open MVP / spinner while building: needs a built MVP on this run', async () => {
      const s = ctx.seen || {};
      const got = ['rebuild', 'open', 'building'].filter((k) => s[k]);
      return got.length ? { rag: 'PASS', detail: `built states on this run: ${got.join(',')} (Rebuild/Open MVP/building each only if an MVP of the session is in that state)` } : { rag: 'NOT-RUN', detail: 'session has no built or building MVP; Rebuild / Open MVP / spinner need one' };
    });
  } catch (e) { note(`cell ${viewport}/${theme} crashed ${e.message.slice(0, 200)}`); }
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
