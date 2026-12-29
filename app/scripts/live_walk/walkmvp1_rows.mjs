// walkmvp1: MVP page rows on a built MVP (REQ-011, 013, 014, 017, 019, 025, 063, 086) at 1440x900 and 1280x800.
// WALK_APP = the Inspire App (token covers the generated App too). --session ID --uc TITLE [--gen URL]: the generated App URL, read from the Build page when absent.
// Rows R019 and R025 read the Inspire pages; the others read the generated App. One shot per row and viewport, named <ROW>_<viewport>. A row that cannot be reached is BLOCKED with the reason.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { createRequire } from 'node:module';
const { plural } = createRequire(import.meta.url)('../../backend/lib/plural.js');

const a = args(); const out = a.out; const session = String(a.session || ''); const UC = String(a.uc || '');
const res = results(out, { walk: 'walkmvp1_rows', session, uc: UC });
const browser = await launch();
const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
let gen = a.gen || '';

for (const [vp, tag] of [['desktop', '1440x900'], ['laptop', '1280x800']]) {
  const ctx = await openContext(browser, { viewport: vp });
  const { page, log } = ctx;
  const text = () => page.locator('body').innerText();
  const row = async (id, fn) => {
    const m = mark(log); const r = { id, vp: tag };
    try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = norm(e.message).slice(0, 300); }
    await settle(page, 800);
    r.shot = `shots/${id}_${vp}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m));
    const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = r.rag === 'BLOCKED' ? 'BLOCKED' : r.error || dirty ? 'FAIL' : r.rag || 'PASS';
    res.rows.push(r); res.save(); console.log(r.rag, id, tag, r.error || r.detail || '');
  };
  const goInspire = async (hash) => { await page.goto(`${APP}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000); };
  const genUrl = async () => {
    if (gen) return gen;
    await goInspire(`#/build/${session}`);
    gen = (await page.locator('[data-open-app]').first().getAttribute('href').catch(() => '')) || '';
    return gen;
  };
  const openGen = async (hash = '') => { await page.goto(`${gen}/${hash}`, { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 8000); };
  const menu = async (name) => { // avatar menu entry by its visible name
    await page.locator('[data-avatar-menu] .av-b').click(); await page.waitForTimeout(500);
    await page.getByRole('menuitem', { name }).first().click(); await settle(page, 3000);
  };

  // R019: the use case card links to each built asset (Inspire Review page)
  await row('R019', async () => {
    await goInspire(`#/review/${session}`);
    const card = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${UC}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Open MVP/ }) }).last();
    if (!(await card.count())) return { rag: 'BLOCKED', detail: `no use case card with Open MVP for "${UC}" on the Review page` };
    const names = await card.evaluate((c) => [...c.querySelectorAll('a,button')].filter((e) => e.offsetParent).map((e) => `${(e.innerText || e.getAttribute('aria-label') || '').trim()}|${e.getAttribute('href') || ''}`));
    writeFileSync(`${out}/R019_card_${vp}.txt`, names.join('\n'));
    const want = ['Open MVP', 'Open App', 'Open Dashboard'];
    const have = want.filter((w) => names.some((n) => n.startsWith(w)));
    return { detail: `card controls: ${names.map((n) => n.split('|')[0]).join(', ')}; missing: ${want.filter((w) => !have.includes(w)).join(', ') || 'none'}`, rag: have.length === want.length ? 'PASS' : 'FAIL' };
  });
  // R025: run total at stake across its MVPs (Review header)
  await row('R025', async () => {
    await goInspire(`#/review/${session}`);
    const t = await text(); writeFileSync(`${out}/R025_review_${vp}.txt`, t);
    const hits = t.split('\n').map(norm).filter((l) => /at stake/i.test(l));
    return { detail: `lines with "at stake": ${hits.slice(0, 3).join(' // ') || 'none'}`, rag: hits.length ? 'PASS' : 'FAIL' };
  });

  if (!(await genUrl())) {
    for (const id of ['R011', 'R013', 'R014', 'R017', 'R063', 'R086']) await row(id, async () => ({ rag: 'BLOCKED', detail: 'no generated App: the Build page has no Open App link' }));
    await ctx.context.close(); continue;
  }
  // R011: use-case dropdown beside the user name switches use cases
  await row('R011', async () => {
    await openGen('');
    const sw = page.locator('[data-switcher]').first(); await sw.waitFor({ timeout: 20000 });
    const [b1, b2] = [await sw.boundingBox(), await page.locator('[data-avatar-menu]').first().boundingBox()];
    const beside = !!(b1 && b2 && Math.abs((b1.y + b1.height / 2) - (b2.y + b2.height / 2)) < 30);
    const before = norm(await page.locator('h1').first().innerText());
    await sw.click(); await page.waitForTimeout(800);
    const opts = await page.locator('[role=option][data-case]').evaluateAll((l) => l.map((x) => x.getAttribute('data-case')));
    if (opts.length < 2) return { rag: 'BLOCKED', detail: `dropdown lists ${plural(opts.length, 'use case')}, beside user name: ${beside}; a switch needs a second built MVP of the same business` };
    await page.locator('[role=option][data-case]:not([aria-selected=true])').first().click(); await settle(page, 5000);
    const after = norm(await page.locator('h1').first().innerText());
    return { detail: `lists ${opts.length}, beside user name ${beside}; h1 "${before}" -> "${after}"`, rag: beside && after !== before ? 'PASS' : 'FAIL' };
  });
  // R013: Settings shows how to measure, set a target, how it is calculated
  await row('R013', async () => {
    await openGen(''); await menu(/^Settings/);
    const s = norm(await page.locator('[data-settings]').first().innerText()); writeFileSync(`${out}/R013_settings_${vp}.txt`, s);
    const has = { measure: /measur/i.test(s), target: /target/i.test(s), calculated: /calculat/i.test(s) };
    return { detail: `Settings text has measure ${has.measure}, target ${has.target}, calculated ${has.calculated} (${s.length} chars)`, rag: Object.values(has).every(Boolean) ? 'PASS' : 'FAIL' };
  });
  // R014: the Tour explains every action on the page: each visible [data-tour] anchor must be a tour step
  await row('R014', async () => {
    await openGen('');
    const anchors = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-tour]')].filter((e) => e.offsetParent).map((e) => e.getAttribute('data-tour')))]);
    await menu(/^Take the tour/);
    const seen = []; const titles = [];
    for (let k = 0; k < 40; k++) {
      const on = await page.locator('[data-tour-on]').first().getAttribute('data-tour-on').catch(() => null); if (!on) break;
      seen.push(on); titles.push(norm(await page.locator('.tour-pop').innerText().catch(() => '')).slice(0, 160));
      const next = page.locator('[data-tour-next]'); const last = /^done$/i.test(norm(await next.innerText().catch(() => '')));
      await next.click(); await page.waitForTimeout(700); if (last) break;
    }
    writeFileSync(`${out}/R014_tour_${vp}.txt`, titles.join('\n'));
    const missed = anchors.filter((x) => !seen.includes(x));
    return { detail: `tour steps ${seen.length}: ${seen.join(',')}; page anchors ${anchors.length}; not in tour: ${missed.join(',') || 'none'}`, rag: seen.length && !missed.length ? 'PASS' : 'FAIL' };
  });
  // R017: header = one title, one question, one meta line
  await row('R017', async () => {
    await openGen('');
    const h = await page.evaluate(() => { const ph = document.querySelector('header.ph'); const n = (s) => ph ? ph.querySelectorAll(s).length : -1; const meta = ph?.querySelector('.ph-meta'); return { h1: n('h1'), q: n('.ph-q'), meta: n('.ph-meta'), metaText: meta ? meta.innerText.replace(/\s+/g, ' ') : '', metaLines: meta ? Math.round(meta.getBoundingClientRect().height / (parseFloat(getComputedStyle(meta).lineHeight) || 18)) : 0, text: ph ? ph.innerText.replace(/\s+/g, ' ').slice(0, 400) : '' }; });
    writeFileSync(`${out}/R017_header_${vp}.txt`, JSON.stringify(h, null, 1));
    return { detail: `h1 ${h.h1}, question ${h.q}, meta ${h.meta} (${plural(h.metaLines, 'line')}): ${h.metaText.slice(0, 160)}`, rag: h.h1 === 1 && h.q === 1 && h.meta === 1 && h.metaLines <= 1 ? 'PASS' : 'FAIL' };
  });
  // R063: App title equals the use case name
  await row('R063', async () => {
    await openGen('');
    const h1 = norm(await page.locator('h1').first().innerText()); const title = await page.title();
    return { detail: `h1 "${h1}", document title "${title}", Build page use case "${UC}"`, rag: UC && h1.toLowerCase() === UC.toLowerCase() ? 'PASS' : 'FAIL' };
  });
  // R086: the to-do count is not shown twice (dashboard and Plan)
  await row('R086', async () => {
    const counts = {};
    await openGen('');
    const count = () => page.locator('[data-todo-count]').evaluateAll((l) => l.filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    counts.dashboard = await count();
    await page.locator('[data-avatar-menu] .av-b').click(); await page.waitForTimeout(500);
    if (await page.getByRole('menuitem', { name: /Plan/ }).count()) { await page.getByRole('menuitem', { name: /Plan/ }).first().click(); await settle(page, 4000); counts.plan = await count(); } else await page.keyboard.press('Escape');
    writeFileSync(`${out}/R086_counts_${vp}.json`, JSON.stringify(counts, null, 1));
    const twice = Object.entries(counts).filter(([, l]) => l.length > 1 || new Set(l).size < l.length);
    return { detail: `to-do count elements ${JSON.stringify(counts)}`, rag: twice.length ? 'FAIL' : 'PASS' };
  });
  await ctx.context.close();
}
res.save(); await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
