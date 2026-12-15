// REQ-527 (generated App shell, the walkable part of REQ-506) and REQ-543 (Make it yours, help level, tour of at most 5 stops).
// Usage: --genapp is not needed: WALK_APP is the generated App. Rows per viewport: 527-shell, 543-ask, 543-skip, 543-tour.
import { checks, SCREENS } from './rowwalk.mjs';
const lib = await import('./walklib.mjs');
const a = lib.args();
const MY = 'inspire-app-my';
const READY = '.kpi-v, .hcard, [data-page-section], [data-genie-full], .todo';
const stored = (page) => page.evaluate((k) => { const all = JSON.parse(localStorage.getItem(k) || '{}'); const who = Object.keys(all)[0]; const m = all[who] || {}; return { who: !!who, workMode: m.workMode, help: m.help, motion: m.motion }; }, MY);
const load = async (page, q) => { await page.goto(`${lib.APP}/${q}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForSelector(READY, { timeout: 45000 }).catch(() => {}); await page.waitForTimeout(2500); };
const rows = {
  async 'REQ-527_shell'(page, c) {
    await load(page, '?tour=0');
    const m = await page.evaluate(() => ({
      menu: !!document.querySelector('[data-avatar-menu]'), genie: !!document.querySelector('[data-mode="genie"]'),
      tabs: document.querySelectorAll('nav a, nav button, [role=tab]').length,
      side: document.documentElement.scrollWidth - innerWidth, text: document.body.innerText.length,
      chip: !!document.querySelector('[data-value-chip], .top-value, .value-chip'),
      bad: /(Traceback|Something went wrong|Internal Server Error|undefined|NaN|\[object Object\])/.exec(document.body.innerText)?.[0] || '' }));
    c.ok(m.menu, 'no avatar menu (user name control) at the top');
    c.ok(m.genie, 'no Genie mode switch');
    c.ok(m.text > 200, 'page nearly empty');
    c.ok(m.side <= 1, `sideways scroll ${m.side}px`);
    c.ok(!m.bad, `defect text ${m.bad}`);
    c.ok(m.tabs <= 8, `${m.tabs} tabs/links in nav: not simple`);
    return `menu=${m.menu} genie=${m.genie} navItems=${m.tabs} valueChip=${m.chip} sideways=${m.side}`;
  },
  async 'REQ-543_ask'(page, c) {
    await load(page, '?onboard=1');
    const dlg = page.locator('[data-onboarding]');
    await dlg.waitFor({ timeout: 20000 }).catch(() => c.ok(false, 'Make it yours dialog did not open'));
    c.ok(await page.locator('[data-onb-q]').count() === 1, 'not one question at a time');
    const pick = async (q, o) => { await page.locator(`[data-onboarding] [data-onb-q="${q}"]`).waitFor({ timeout: 8000 }); await page.locator(`[data-onb-opt="${o}"]`).click(); await page.locator('[data-onb-next]').click(); };
    await pick('work', 'all'); await pick('help', 'guide'); await pick('motion', 'lively');
    await dlg.waitFor({ state: 'detached', timeout: 8000 }).catch(() => c.ok(false, 'dialog stayed after Done'));
    const s = await stored(page); c.ok(s.workMode === 'all' && s.help === 'guide' && s.motion === 'lively', `stored ${JSON.stringify(s)}`);
    await page.screenshot({ path: `${a.out}/shots/REQ-543_ask_done_${a._vp}.png` }).catch(() => {});
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000);
    c.ok(await dlg.count() === 0, 'asked again after reload');
    await page.locator('[data-avatar-menu] button').first().click();
    await page.locator('[data-avatar-menu] [role="menuitem"]').filter({ hasText: /^Settings$/ }).first().click();
    const g = page.locator('[data-group="make_it_yours"]'); await g.waitFor({ timeout: 10000 }).catch(() => c.ok(false, 'Settings has no Make it yours group'));
    const v = await g.locator('select').evaluateAll((x) => x.map((e) => e.value)).catch(() => []);
    c.ok(JSON.stringify(v) === '["all","guide","lively"]', `Settings shows ${JSON.stringify(v)}`);
    await g.locator('select[name="my_motion"]').selectOption('off').catch(() => c.ok(false, 'cannot change motion'));
    c.ok((await stored(page)).motion === 'off', 'Settings change not stored');
    return `stored=${JSON.stringify(await stored(page))} settingsValues=${JSON.stringify(v)}`;
  },
  async 'REQ-543_skip'(page, c) {
    await load(page, '?onboard=1');
    const dlg = page.locator('[data-onboarding]');
    await dlg.waitFor({ timeout: 20000 }).catch(() => c.ok(false, 'dialog did not open'));
    await page.locator('[data-onb-skip]').click();
    await dlg.waitFor({ state: 'detached', timeout: 8000 }).catch(() => c.ok(false, 'dialog stayed after Skip'));
    const s = await stored(page); c.ok(s.workMode === 'auto' && s.help === 'guide' && s.motion === 'calm', `Skip stored ${JSON.stringify(s)}`);
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(3000);
    c.ok(await dlg.count() === 0, 'asked again after Skip + reload');
    return `skipStored=${JSON.stringify(s)}`;
  },
  async 'REQ-543_tour'(page, c) {
    await load(page, '?onboard=1');
    await page.locator('[data-onb-skip]').click().catch(() => c.ok(false, 'no dialog to skip'));
    await page.waitForTimeout(500);
    await load(page, '?tour=1');
    await page.waitForSelector('.tour-step', { timeout: 20000 }).catch(() => c.ok(false, 'tour did not open with ?tour=1'));
    const t = ((await page.locator('.tour-step').first().textContent().catch(() => '')) || '').trim();
    const n = Number((/\/\s*(\d+)/.exec(t) || [])[1]);
    c.ok(n >= 1 && n <= 5, `tour shows "${t}": more than 5 stops or unreadable`);
    await page.screenshot({ path: `${a.out}/shots/REQ-543_tour_step1_${a._vp}.png` }).catch(() => {});
    await page.keyboard.press('Escape'); await page.waitForSelector('.tour', { state: 'detached', timeout: 8000 }).catch(() => c.ok(false, 'Esc did not close tour'));
    await page.locator('[data-avatar-menu] button').first().click();
    await page.getByRole('menuitem', { name: 'Take the tour' }).click().catch(() => c.ok(false, 'no Take the tour menu item'));
    await page.waitForSelector('.tour-pop', { state: 'attached', timeout: 15000 }).catch(() => c.ok(false, 'Take the tour did not open it'));
    return `tourStep="${t}" stops=${n}`;
  },
};
const out = a.out; const res = lib.results(out, { walk: 'REQ-527-543', title: 'Generated App shell, Make it yours, tour' });
const browser = await lib.launch(); let red = 0;
{ const { context, page } = await lib.openContext(browser, { viewport: 'desktop' });
  const r = await page.goto(`${lib.APP}/assets/app.js`).catch(() => null); const buf = r ? await r.body() : Buffer.from('');
  const { createHash } = await import('node:crypto'); res.assetSha256 = createHash('sha256').update(buf).digest('hex'); res.assetStatus = r ? r.status() : 0;
  console.log(`ASSET app.js status=${res.assetStatus} sha256=${res.assetSha256}`); await context.close(); }
for (const viewport of SCREENS) for (const [name, fn] of Object.entries(rows)) {
  const { context, page, log } = await lib.openContext(browser, { viewport, theme: 'light' }); a._vp = viewport;
  const c = checks(); const row = { id: `${name}_${viewport}`, viewport, title: name }; let note = '';
  try { note = await fn(page, c); } catch (e) { c.failures.push(`harness: ${String(e.message).split('\n')[0].slice(0, 250)}`); }
  row.failures = c.failures; row.note = note; row.shot = `shots/${name}_${viewport}.png`;
  await page.screenshot({ path: `${out}/${row.shot}` }).catch((e) => { row.shotError = e.message.slice(0, 100); });
  Object.assign(row, log); row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(`${row.rag} ${row.id} ${note} failures=${row.failures.join(' | ')} console=${log.consoleErrors.length} page=${log.pageErrors.length} bad=${log.badResponses.join(',')}`);
  res.rows.push(row); await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
