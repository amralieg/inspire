// D-OPTGRANT (REQ-131, REQ-216): on the installed build, an optional grant on the Build page opens Permission Required labelled optional, with Copy, and never gates a rebuild.
// A fresh install has no build with a grant, so the walk answers the Build page's own reads (results, usecases, implement/history) with one built use case whose asset_status
// carries one optional Lakebase grant; the page, its bundle and the dialog are the served ones. Args: --expect-assets index-XXXX.js,index-YYYY.css (the build's asset names).
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
import { permissionStatement } from './permissionStatements.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'D-OPTGRANT', title: 'Optional grant opens Permission Required labelled optional, with Copy' });
const SID = '987654';
const OPTIONAL = { statements: [permissionStatement('createDatabase')], instructions: [], principal: 'builder@example.com',
  why: 'Optional: pages load faster once your admin runs this. Until then the App reads Delta tables.', optional: true };
const ROW = { session_id: SID, use_case_id: 'N01-U01', spec_version: 1, status: 'ready_with_warnings', change_classes: 'initial', created_by: 'owner@example.com',
  updated_at: '2026-10-25T04:00:00Z', spec_json: '{}', asset_status: { permissions: [OPTIONAL] } };  // the history and status routes return asset_status parsed (an object), not a JSON string
const UC = { use_case_id: 'N01-U01', Name: 'Predict churn', Statement: 'Find customers likely to leave', Solution: 'Rank by risk', Priority: 'High', _domain: 'Sales' };
const json = (route, body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
const browser = await launch(); let red = 0;
for (const viewport of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const id = `D-OPTGRANT_${viewport}`; const failures = []; const seen = [];
  await context.route('**/api/inspire/**', (route) => {
    const u = new URL(route.request().url()); const p = u.pathname;
    if (route.request().method() !== 'GET') return route.continue();
    if (p.endsWith('/api/inspire/usecases')) { seen.push(p); return json(route, { usecases: [UC] }); }
    if (p.endsWith('/api/inspire/results')) { seen.push(p); return json(route, { results: null }); }
    if (p.endsWith('/api/inspire/implement/history')) { seen.push(p); return json(route, { latest: [ROW], notebook_run: null }); }
    if (p.endsWith('/api/inspire/implement/status')) { seen.push(p); return json(route, { history: [ROW], latest: ROW }); }
    // Every other read of this fresh install is answered empty, so the walk sees no 403 from tables the install has not built.
    seen.push(p); return json(route, {});
  });
  try {
    await page.goto(`${APP}/#/build/${SID}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    log.note = `assets ${assets.join(',')}; mocked reads ${[...new Set(seen)].join(',')}`;
    for (const want of String(a['expect-assets'] || '').split(',').filter(Boolean)) if (!assets.includes(want)) failures.push(`served asset ${want} missing`);
    const note = page.locator('[data-permission-note]').first();
    if (!(await note.waitFor({ state: 'visible', timeout: 20000 }).then(() => true, () => false))) failures.push('no inline permission note on the Build page');
    else {
      await note.getByRole('button', { name: 'See the grant', exact: true }).click({ timeout: 10000 });
      const dialog = page.locator('[data-permission-dialog=""]').first();
      await dialog.waitFor({ timeout: 15000 });
      const text = await dialog.innerText();
      if (!/Optional: pages load faster once your admin runs this\./.test(text)) failures.push('dialog does not say the grant is optional');
      if (/Ask your admin to grant this permission/.test(text)) failures.push('an optional grant is presented as one the person must act on');
      await dialog.locator('details[data-permission-advanced=""]').evaluate((el) => { el.open = true; }).catch(() => failures.push('no Advanced section'));
      if (!(await dialog.getByRole('button', { name: 'Copy', exact: true }).count())) failures.push('dialog has no Copy button');
      log.note += `; dialog text ${text.replace(/\s+/g, ' ').slice(0, 160)}`;
      await page.screenshot({ path: `${out}/shots/${id}.png` }).catch(() => {});
    }
  } catch (e) { failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
  const shot = `shots/${id}.png`; await page.screenshot({ path: `${out}/${shot}` }).catch(() => {});
  const rag = !failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (rag !== 'PASS') red++;
  console.log(`${rag} ${id} failures=${failures.join(' | ')} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')} ${log.note || ''}`);
  res.rows.push({ id, viewport, rag, failures, shot, note: log.note, consoleErrors: log.consoleErrors, pageErrors: log.pageErrors, badResponses: log.badResponses });
  await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
