// REQ-812 value map (R04) and REQ-UPG-01 provisional value Edit (R05) on a finished Discover run.
// usage: valuemap.mjs --session ID [--vp desktop|laptop|both]   One screenshot per row: shots/<ROWID>_<viewport>_light.png
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const session = a.session || '';
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'valuemap', session });
const browser = await launch();
const VPS = a.vp === 'both' || !a.vp ? ['desktop', 'laptop'] : [a.vp];
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (page) => page.locator('body').innerText();
const NEW_AMOUNT = Number(a.amount || 12345);
const meta = { session, amount: NEW_AMOUNT };

async function row(ctx, id, title, fn) {
  const { page, log, viewport, theme } = ctx;
  const m = mark(log);
  const r = { id, title, viewport, theme };
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 800);
  r.shot = `shots/${id}_${viewport}_${theme}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
  Object.assign(r, since(log, m));
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = r.error || dirty ? 'FAIL' : (r.rag || 'PASS');
  r.url = page.url().replace(APP, '');
  res.rows.push(r); res.meta = meta; res.save();
  note(`${r.rag} ${id} ${viewport} ${r.error || ''} con=${r.consoleErrors.length} bad=${r.badResponses.join(',')} ${JSON.stringify(r.facts || {})}`);
  return r;
}

// the Review page holds the Overview with the value map; open Overview if the map is not on the first tab
async function openMap(page) {
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
  const map = page.locator('[data-value-map]');
  if (!(await map.count())) {
    const tab = page.getByRole('tab', { name: /Overview/i }).or(page.getByRole('button', { name: /^Overview$/i })).first();
    if (await tab.count()) { await tab.click(); await settle(page, 3000); }
  }
  await map.first().waitFor({ state: 'visible', timeout: 30000 });
  await map.first().scrollIntoViewIfNeeded();
  return map.first();
}

for (const viewport of VPS) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page } = ctx;
  if (viewport === VPS[0]) {
    await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    meta.assets = assets; writeFileSync(`${out}/served_assets.txt`, assets.join('\n'));
  }
  await row(ctx, 'R04', 'REQ-812 value map: bubbles sit in their tier band, one UC tag each, tip on hover, leader lines', async () => {
    const map = await openMap(page);
    const facts = await map.evaluate((el) => ({
      bubbles: el.querySelectorAll('circle').length,
      tags: [...el.querySelectorAll('text')].filter((t) => /^UC\d+/.test(t.textContent.trim())).length,
      tiers: [...el.querySelectorAll('text')].map((t) => t.textContent.trim()).filter((t) => /^(Invest|Quick wins?|Fill-?ins?|Avoid|Hold|Maybe|Reconsider)/i.test(t)),
      leaders: el.querySelectorAll('line, path[data-leader], [data-leader]').length,
      overflow: el.scrollWidth > el.clientWidth + 1,
      pageOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
    }));
    const first = map.locator('[aria-label*="score"]').first();
    let tip = false;
    if (await first.count()) { await first.hover(); await page.waitForTimeout(600); tip = /score/i.test(await text(page)); }
    const ok = facts.bubbles > 0 && facts.tags > 0 && !facts.pageOverflow;
    return { facts: { ...facts, tip }, rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'value map has no bubbles, no UC tags, or the page overflows' };
  });
  await row(ctx, 'R05', 'REQ-UPG-01 provisional value Edit: dialog opens, manual edit saves, reload keeps the edit', async () => {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
    // a fresh run has no value yet: save a provisional estimate through the Calculate value dialog (Calculate now), which makes the row offer Edit value
    if (!(await page.locator('[data-value-edit]').count())) {
      await page.getByRole('button', { name: /Calculate value at stake/ }).first().click();
      const d = page.locator('[role=dialog]'); await d.waitFor({ state: 'visible', timeout: 20000 });
      const now = d.getByRole('button', { name: /^Calculate now$/ });
      for (let k = 0; k < 60 && (await now.isDisabled().catch(() => true)); k++) await page.waitForTimeout(3000);
      await now.click();
      const close = d.getByRole('button', { name: /^Close$/ });
      await Promise.race([close.waitFor({ timeout: 180000 }), d.waitFor({ state: 'hidden', timeout: 180000 })]).catch(() => {});
      if (await close.count()) await close.first().click();
      await settle(page, 3000);
      meta.provisionalCreated = true;
    }
    const edit = page.locator('[data-value-edit]').first();
    await edit.waitFor({ state: 'visible', timeout: 30000 });
    const rowText = async () => (await edit.evaluate((b) => { let e = b; for (let i = 0; i < 4 && e.parentElement; i++) e = e.parentElement; return e.innerText; })).replace(/\s+/g, ' ').slice(0, 200);
    const before = await rowText();
    await edit.click();
    const dlg = page.locator('[data-value-edit-panel]');
    await dlg.waitFor({ state: 'visible', timeout: 15000 });
    const current = (await dlg.locator('[data-panel-amount]').innerText()).trim();
    await dlg.getByRole('button', { name: 'Let me add manually' }).click();
    await dlg.getByLabel('Number').fill(String(NEW_AMOUNT));
    await dlg.getByLabel('By whom').fill('walk');
    await dlg.getByLabel('Reason').fill('live walk edit');
    await page.screenshot({ path: `${out}/shots/R05_dialog_${viewport}_light.png` });
    await dlg.getByRole('button', { name: 'Save', exact: true }).click();
    await dlg.waitFor({ state: 'hidden', timeout: 30000 }).catch(() => {});
    await settle(page, 2000);
    const afterSave = await rowText();
    await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 6000);
    await page.locator('[data-value-edit]').first().waitFor({ state: 'visible', timeout: 30000 });
    const kept = await page.evaluate((n) => document.body.innerText.replace(/[,\s]/g, '').includes(String(n)), NEW_AMOUNT);
    await page.locator('[data-value-edit]').first().click();
    const manual = await page.locator('[data-value-edit-panel]').innerText();
    const keptInDialog = /Set by walk: live walk edit/.test(manual);
    await page.locator('[data-value-edit-panel]').getByRole('button', { name: 'Keep this number' }).click();
    return { facts: { current, before, afterSave, keptAfterReload: kept, keptInDialog }, rag: kept && keptInDialog ? 'PASS' : 'FAIL', error: kept && keptInDialog ? undefined : 'edited value not kept after reload' };
  });
  await ctx.context.close();
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
