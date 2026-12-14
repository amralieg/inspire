// Generated-App lifecycle on the Build page (REQ-800, REQ-445), as the walk SP.
// --phase watch --session S --uc "<title>" [--minutes N]: open the Build page, wait for the MVP to finish, write tiles + links.
// --phase uninstall --session S --uc "<title>": Uninstall this use case -> confirm -> wait for "Uninstalled".
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const phase = a.phase || 'watch';
const res = results(out, { walk: `life-${phase}`, phase, session: a.session, uc: a.uc });
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
const browser = await launch();
const ctx = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' }); ctx.bodies = [];
ctx.page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) ctx.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); });
const { page, log } = ctx;
const text = () => page.locator('body').innerText();
async function row(id, title, fn) {
  const m = mark(log); const b0 = ctx.bodies.length; const r = { id, title, viewport: ctx.viewport }; const t0 = Date.now();
  try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  await settle(page, 1000);
  r.shot = `shots/${id}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m)); if (ctx.bodies.length > b0) r.badBodies = ctx.bodies.slice(b0);
  r.url = page.url().replace(APP, ''); r.seconds = Math.round((Date.now() - t0) / 1000);
  r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.badResponses.length ? 'FAIL' : (r.rag || 'PASS');
  res.rows.push(r); res.save(); note(`${r.rag} ${id} err=${r.error || ''} bad=${r.badResponses.join(',')} con=${r.consoleErrors.length}`);
  return r;
}
const tiles = () => page.evaluate(() => [...document.querySelectorAll('[data-asset-tile],[data-asset-panel]')].map((e) => ({
  id: e.getAttribute('data-asset-tile') || e.getAttribute('data-asset-panel'), state: (e.querySelector('[data-tile-state]')?.innerText || '').trim(),
  links: [...e.querySelectorAll('a[href]')].map((x) => x.href), text: e.innerText.replace(/\s+/g, ' ').slice(0, 160) })));
async function openBuild() {
  await page.goto(`${APP}/#/build/${a.session}/${a.ucid}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 8000);
}
if (phase === 'watch') {
  await row('L01_build_page', 'Open the Build page of the use case', async () => { await openBuild(); writeFileSync(`${out}/build_open.txt`, await text()); });
  let last = '';
  await row('L02_build_wait', 'Wait for the MVP build to finish', async () => {
    const t0 = Date.now(); let done = false;
    while (Date.now() - t0 < (Number(a.minutes) || 40) * 60000) {
      await page.waitForTimeout(45000);
      const t = await text(); const tl = await tiles().catch(() => []); const s = JSON.stringify(tl.map((x) => [x.id, x.state]));
      if (s !== last) { note(`tiles ${s}`); last = s; writeFileSync(`${out}/build_${Math.round((Date.now() - t0) / 60000)}min.txt`, t); }
      if (/Uninstall this use case/.test(t) && !/Building|Queued|Waiting/.test(tl.map((x) => x.state).join(' '))) { done = true; break; }
      if (/failed|could not/i.test(t.slice(0, 1500)) && !/Building/.test(t)) { note('failure text seen'); }
    }
    writeFileSync(`${out}/build_final.txt`, await text());
    const tl = await tiles(); writeFileSync(`${out}/tiles.json`, JSON.stringify(tl, null, 1));
    return { done, tiles: tl.map((x) => `${x.id}:${x.state}`), rag: done ? 'PASS' : 'FAIL', error: done ? undefined : 'build did not finish in time' };
  });
}
if (phase === 'uninstall') {
  await row('U01_open', 'Open the Build page of the built use case', async () => { await openBuild(); writeFileSync(`${out}/pre_uninstall.txt`, await text()); writeFileSync(`${out}/tiles_pre.json`, JSON.stringify(await tiles(), null, 1)); });
  await row('U02_dialog', 'Press Uninstall this use case: the dialog lists what is removed', async () => {
    await page.getByRole('button', { name: /Uninstall this use case/ }).first().click(); await page.locator('[role=dialog]').last().waitFor({ timeout: 20000 });
    const d = await page.locator('[role=dialog]').last().innerText(); writeFileSync(`${out}/uninstall_dialog.txt`, d); return { dialog: d.replace(/\n+/g, ' / ').slice(0, 500) };
  });
  await row('U03_confirm', 'Confirm the uninstall and wait for Uninstalled', async () => {
    await page.locator('[role=dialog]').last().locator('input').first().fill(a.ucid); await page.waitForTimeout(500);
    await page.locator('[role=dialog]').last().getByRole('button', { name: /^Uninstall / }).last().click();
    const t0 = Date.now(); let ok = false;
    while (Date.now() - t0 < (Number(a.minutes) || 20) * 60000) {
      await page.waitForTimeout(3000); const t = await text();
      const refused = ctx.bodies.find((x) => /^40[13] \/api\/inspire\/implement\/submit/.test(x)); if (refused) return { rag: 'FAIL', error: `submit refused: ${refused}` };
      if (/Uninstalled in v|v\d+ uninstalled/.test(t)) { ok = true; break; }
    }
    writeFileSync(`${out}/post_uninstall.txt`, await text()); writeFileSync(`${out}/tiles_post.json`, JSON.stringify(await tiles(), null, 1));
    return { rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'no Uninstalled state in time' };
  });
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
