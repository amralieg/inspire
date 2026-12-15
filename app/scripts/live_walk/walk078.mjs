// REQ-078 walk: defaults endpoint (wizard skipped), served asset hash, value/estimates and value/totals status, then Review, Build, Build next and the use-case drawer.
// Usage: --build <short sha> [--session <finished run id>]. One screenshot per row and viewport (shots/<row>_<viewport>.png), a PASS/FAIL per row.
import * as lib from './walklib.mjs';
import { finishedSessions, liveUseCases, verdictOf } from './walk078pick.mjs';

const a = lib.args();
const res = lib.results(a.out, { walk: 'walk078', build: a.build || '' });
const browser = await lib.launch();
let red = 0;

for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' });
  const shared = {};
  const row = async (id, title, fn) => {
    const m = lib.mark(log); const r = { id: `${id}_${viewport}`, viewport, title, failures: [] };
    try { const note = await fn(r.failures, r); if (note) r.note = note; } catch (e) { r.failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`); }
    r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${a.out}/${r.shot}` }).catch((e) => { r.shotError = e.message.slice(0, 100); });
    Object.assign(r, lib.since(log, m));
    r.rag = verdictOf(r);
    if (r.rag === 'FAIL') red++;
    console.log(`${r.rag} ${r.id} ${r.note || ''}${r.blocked ? ` blocked=${r.blocked}` : ''} failures=${r.failures.join(' | ')} console=${r.consoleErrors.length} bad=${r.badResponses.join(',')}`);
    res.rows.push(r);
  };
  const getJson = async (path) => { const r = await context.request.get(lib.APP + path); return { status: r.status(), body: await r.json().catch(() => null) }; };

  await row('R01', 'defaults endpoint: wizard skipped', async (f) => {
    await page.goto(lib.APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await lib.settle(page, 3000);
    const d = await getJson('/api/defaults');
    if (d.status !== 200) { f.push(`GET /api/defaults status ${d.status}`); return; }
    shared.db = d.body.inspireDatabase; shared.wh = d.body.warehouseId;
    if (d.body.envSkipsSetupWizard !== true) f.push(`envSkipsSetupWizard=${d.body.envSkipsSetupWizard}`);
    if (!shared.db || !shared.wh) f.push('inspireDatabase or warehouseId empty');
    shared.build = JSON.stringify({ build: d.body.build, frontendBuild: d.body.frontendBuild, agentVersion: d.body.agentVersion });
    return `envSkipsSetupWizard=${d.body.envSkipsSetupWizard} agentVersion=${d.body.agentVersion}`;
  });

  await row('R02', 'served asset hash equals the build', async (f) => {
    const html = await (await context.request.get(lib.APP + '/')).text();
    const assets = [...new Set(html.match(/assets\/[A-Za-z0-9._-]+\.(?:js|css)/g) || [])];
    if (!assets.length) f.push('no asset in served index.html');
    if (a.build && !(shared.build || '').includes(a.build)) f.push(`build ${a.build} not in defaults build info ${String(shared.build).slice(0, 300)}`);
    for (const p of assets.slice(0, 3)) { const r = await context.request.get(`${lib.APP}/${p}`); if (r.status() !== 200) f.push(`asset ${p} status ${r.status()}`); }
    return `assets=${assets.slice(0, 3).join(',')} build=${String(shared.build).slice(0, 240)}`;
  });

  await row('R03', 'session list: a finished run exists', async (f) => {
    const q = `inspire_database=${encodeURIComponent(shared.db)}&warehouse_id=${encodeURIComponent(shared.wh)}`;
    const s = await getJson(`/api/inspire/sessions?${q}`);
    if (s.status !== 200) { f.push(`sessions status ${s.status}`); return; }
    const list = s.body.sessions || s.body.rows || s.body || [];
    const arr = Array.isArray(list) ? list : [];
    const cands = a.session ? [String(a.session)] : finishedSessions(arr);
    shared.cands = cands;
    shared.sid = '';
    for (const sid of cands.slice(0, 6)) {
      const r = await getJson(`/api/inspire/results?${q}&session_id=${sid}`);
      if (r.status === 200 && r.body && r.body.results) { shared.sid = sid; break; }
    }
    if (!shared.sid) f.push(`no finished run with results among ${cands.length} candidates`);
    return `sessions=${arr.length} statuses=${[...new Set(arr.map((x) => x.processing_status))].join("|")} finished=${cands.length} using=${shared.sid}`;
  });

  for (const [id, path, title] of [['R04', 'estimates', 'value/estimates status'], ['R05', 'totals', 'value/totals status']]) {
    await row(id, title, async (f) => {
      const q = `inspire_database=${encodeURIComponent(shared.db)}&warehouse_id=${encodeURIComponent(shared.wh)}`;
      const all = await getJson(`/api/inspire/value/${path}?${q}`);
      const one = shared.sid ? await getJson(`/api/inspire/value/${path}?${q}&session_id=${shared.sid}`) : { status: 'no-session' };
      if (all.status !== 200) f.push(`all-runs ${path} status ${all.status}`);
      if (one.status !== 200) f.push(`session ${path} status ${one.status}`);
      return `all=${all.status} session=${one.status} keys=${Object.keys(one.body || {}).slice(0, 8).join(',')}`;
    });
  }

  const gotoRoute = async (hash) => { await page.goto(`${lib.APP}/#/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await lib.settle(page, 5000); };

  await row('R06', 'Review screen shows value', async (f) => {
    await gotoRoute(`review/${shared.sid}`);
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 }).catch(() => f.push('no use case rows on Review'));
    const t = await page.locator('body').innerText();
    if (!/value|\$|estimate/i.test(t)) f.push('no value text on Review');
  });

  await row('R07', 'Build screen', async (f) => {
    await gotoRoute(`build/${shared.sid}`);
    const t = await page.locator('body').innerText();
    if (!/build/i.test(t) || t.trim().length < 100) f.push('Build screen empty');
  });

  // R08: Build next shows only on the Build page of a live MVP (REQ-512d removed it from Review), so the walk opens a live use case.
  await row('R08', 'Build next section shows value', async (f, r) => {
    const q = `inspire_database=${encodeURIComponent(shared.db)}&warehouse_id=${encodeURIComponent(shared.wh)}`;
    const histories = [];
    for (const sid of (shared.cands || []).slice(0, 20)) histories.push([sid, (await getJson(`/api/inspire/implement/history?${q}&session_id=${sid}`)).body]);
    const lives = liveUseCases(histories);
    if (!lives.length) { r.blocked = `data gap: no live MVP (status ready) in ${histories.length} finished runs on this App`; return `runs_checked=${histories.length}`; }
    // REQ-078: the sibling card "Build next on the same data" carries the value. The "Build another" nudge (data-build-another) names a use case and
    // carries no value, so it is never the check; a live MVP that shares no tables with a sibling has no sibling card, so the next live MVP is tried.
    const sec = page.locator('[data-build-next-step]');
    let live = null;
    for (const cand of lives.slice(0, 8)) {
      await gotoRoute(`build/${cand.sid}/${cand.id}`);
      live = cand;
      if (await sec.first().waitFor({ state: 'visible', timeout: 20000 }).then(() => true, () => false)) break;
      live = null;
    }
    if (!live) { r.blocked = `data gap: none of ${Math.min(lives.length, 8)} live MVPs has a use case sharing its tables (no Build next on the same data card)`; return `live_checked=${Math.min(lives.length, 8)}`; }
    await sec.first().scrollIntoViewIfNeeded();
    const t = await sec.first().innerText();
    if (!/value|\$|estimate/i.test(t)) f.push(`Build next shows no value text: ${t.slice(0, 160)}`);
    return `live=${live.sid}/${live.id}`;
  });

  // R09: the use case drawer opens from Use case details on the Build page (UseCaseDrawer, data-use-case-drawer).
  await row('R09', 'use-case drawer shows value', async (f) => {
    await gotoRoute(`build/${shared.sid}`);
    const opener = page.locator('[data-use-case-details]').first();
    await opener.waitFor({ state: 'visible', timeout: 60000 });
    await opener.click({ timeout: 20000 });
    const d = page.locator('[data-use-case-drawer]');
    await d.first().waitFor({ state: 'visible', timeout: 20000 }).catch(() => f.push('drawer did not open'));
    if (await d.count()) { const t = await d.first().innerText(); if (!/value|\$|estimate/i.test(t)) f.push('drawer shows no value text'); }
  });

  await context.close();
}
await browser.close();
res.save();
process.exit(red ? 1 : 0);
