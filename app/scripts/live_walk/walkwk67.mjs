// REQ-AUD-12 and REQ-769 live walk (wk67), both viewports, one screenshot per row and viewport named <REQ>_<viewport>.png.
// REQ-AUD-12: #/start lists the runs, each with a "Discovery effort saved" box; its figure comes from counts of use cases, live MVPs and documents. The walk opens the box, records the counts it shows and the run ids, so they can be compared to SQL.
// REQ-769: Select all + Calculate value for N on a run's use cases shows a progress bar at the top ("n of N calculated") and a total box on its left whose figure grows.
// Usage: walkwk67.mjs --out DIR [--session ID] [--vp desktop|laptop]. The shot of each row is taken at the moment that proves it (the box open; the bar mid-run).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';

const a = args(); const out = a.out;
const res = results(out, { walk: 'wk67', phase: 'wk67' });
const browser = await launch();
const meta = {}; const save = () => { res.meta = meta; res.save(); };
const limitMs = Number(a.limit || 150) * 1000;

// REQ-769: the run list has no /review/ anchors; each card has an "Open run <name>" button. Click them in turn and keep the first run whose review page lists use cases.
async function findSessions(page, max = 8) {
  const names = await page.getByRole('button', { name: /^Open run / }).evaluateAll((es) => es.map((e) => e.getAttribute('aria-label')));
  const found = [];
  for (const name of names.slice(0, max)) {
    await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    await page.getByRole('button', { name, exact: true }).first().click();
    await page.waitForURL(/#\/review\//, { timeout: 15000 }).catch(() => {});
    const m = page.url().match(/#\/review\/([^/?#]+)/);
    if (!m) continue;
    const ok = await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ state: 'visible', timeout: 15000 }).then(() => true).catch(() => false);
    if (ok) { found.push(m[1]); break; }
  }
  await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  return found;
}

async function row(page, log, id, vp, fn) {
  const m = mark(log); const r = { id: `${id}_${vp}`, req: id, viewport: vp };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  r.shot = `shots/${id}_${vp}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length || r.failedRequests.length;
  r.rag = r.error || (r.failures && r.failures.length) || dirty ? 'FAIL' : 'PASS';
  res.rows.push(r); save(); console.log(`${r.rag} ${r.id} ${r.error || (r.failures || []).join(' | ')} console=${r.consoleErrors.length} bad=${r.badResponses.join(',')}`);
  return r;
}

for (const vp of a.vp ? [a.vp] : ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport: vp, theme: 'light' });
  await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
  writeFileSync(`${out}/served_assets_${vp}.txt`, assets.join('\n')); meta[`assets_${vp}`] = assets;
  await row(page, log, 'REQ-AUD-12', vp, async () => {
    await page.locator('[data-run-boxes]').first().waitFor({ state: 'visible', timeout: 45000 });
    const boxes = await page.locator('[data-run-boxes]').count();
    const saved = await page.locator('[data-saved-open]').count();
    const texts = await page.locator('[data-saved-open]').evaluateAll((es) => es.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    const failures = [];
    if (!saved) failures.push('no "Discovery effort saved" box');
    if (saved !== boxes) failures.push(`${boxes} run boxes but ${saved} saved boxes`);
    await page.locator('[data-saved-open]').first().scrollIntoViewIfNeeded();
    await page.locator('[data-saved-open]').first().click();
    await page.waitForTimeout(800);
    const counts = await page.locator('[data-run-boxes]').first().innerText().then((t) => t.replace(/\s+/g, ' ')).catch(() => '');
    const overall = await page.locator('[data-overall]').count();
    const overallText = overall ? (await page.locator('[data-overall]').first().innerText()).replace(/\s+/g, ' ') : '';
    return { failures, runBoxes: boxes, savedBoxes: saved, savedTexts: texts, firstRunBoxesText: counts.slice(0, 600), overallBands: overall, overallText: overallText.slice(0, 400) };
  });
  // Run cards open through an "Open run <name>" button (ChoosePage), not an anchor: find a finished run with use cases by clicking them in turn (after the AUD-12 row, which needs the list as loaded).
  const session = a.session || (await findSessions(page))[0];
  await row(page, log, 'REQ-769', vp, async () => {
    if (!session) throw new Error('no run on #/start to open (no session id found)');
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ state: 'visible', timeout: 60000 });
    const nCases = await page.getByRole('checkbox', { name: UC_SELECT }).count();
    await page.getByRole('checkbox', { name: 'Select all', exact: true }).check();
    await page.getByRole('button', { name: /^Calculate value for \d+/ }).click();
    const dlg = page.locator('[role=dialog]');
    if (await dlg.count()) { await dlg.getByText(/^All \d+, from the defaults/).click(); await dlg.getByRole('button', { name: /^Calculate \d+/ }).click(); }
    const bar = page.locator('[data-value-run-progress]');
    await bar.waitFor({ state: 'visible', timeout: 60000 });
    const pb = bar.getByRole('progressbar');
    const samples = []; let shot = false; const t0 = Date.now();
    while (Date.now() - t0 < limitMs) {
      const s = await bar.evaluate((el) => {
        const p = el.querySelector('[role=progressbar]'); const t = el.querySelector('[data-total-amount]'); const l = el.querySelector('[data-value-run-label]');
        const box = el.querySelector('[data-value-run-total]'); const bb = box && box.getBoundingClientRect(); const pbr = p && p.getBoundingClientRect(); const eb = el.getBoundingClientRect();
        return { now: p && p.getAttribute('aria-valuenow'), max: p && p.getAttribute('aria-valuemax'), label: l && l.innerText.replace(/\s+/g, ' '), total: t && t.innerText, boxLeft: bb && Math.round(bb.left), barLeft: pbr && Math.round(pbr.left), top: Math.round(eb.top), bottom: Math.round(eb.bottom), firstRowTop: (() => { const c = document.querySelector('input[type=checkbox][aria-label^="Select "]:not([aria-label="Select all"])'); return c ? Math.round(c.getBoundingClientRect().top) : null; })(), done: [...el.querySelectorAll('button')].some((b) => /^Dismiss$/.test(b.innerText.trim())) };
      }).catch(() => null);
      if (s) samples.push({ t: Math.round((Date.now() - t0) / 1000), ...s });
      if (s && !shot && Number(s.now) >= 1 && Number(s.now) < Number(s.max)) { await page.screenshot({ path: `${out}/shots/REQ-769_${vp}_midrun.png` }).catch(() => {}); shot = true; }
      if (s && s.done) break;
      await page.waitForTimeout(2000);
    }
    const last = samples[samples.length - 1] || {};
    const first = samples[0] || {};
    const totals = samples.map((s) => s.total);
    const grew = new Set(totals).size > 1 || (last.done && last.total && last.total !== '0');
    const failures = [];
    if (!last.label || !/\d+ of \d+/.test(last.label)) failures.push(`label is not "n of N": ${last.label}`);
    if (last.boxLeft == null || last.barLeft == null || !(last.boxLeft <= last.barLeft)) failures.push(`total box is not left of the bar (box ${last.boxLeft}, bar ${last.barLeft})`);
    if (!(first.firstRowTop == null || first.bottom <= first.firstRowTop)) failures.push(`progress is not above the use case list (bar bottom ${first.bottom}, first row ${first.firstRowTop})`);
    if (!grew) failures.push(`the total never grew: ${[...new Set(totals)].join(' | ')}`);
    return { failures, session, useCases: nCases, samples: samples.filter((_, i) => i % 3 === 0 || i === samples.length - 1), final: last };
  });
  await context.close();
}
save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
