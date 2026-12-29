// REQ-506 walk of a generated App (WALK_APP = its URL) at 1440x900 and 1280x800. One check and one screenshot per row, R0n_<viewport>.png.
// R01 few side tabs (count recorded) | R02 business gain at the top next to the user name | R03 Genie chat answers with rich UI
// R04 gamification across users (leaderboard or score) | R05 each resolved record shows the business gain.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const rows = [];
const MONEY = /[$€£]\s?\d[\d,.]*\s?[KMB]?|\d[\d,.]*\s?[KMB]?\s?(USD|EUR|GBP)\b/i;
const BAD = /\b(error|failed|exception|traceback|does not exist|undefined|NaN)\b/i;
const MAX_TABS = 6; // "few side tabs": at most 6
const browser = await launch();
const save = () => writeFileSync(`${out}/rows.json`, JSON.stringify(rows, null, 1));
for (const [vp, tag] of [['desktop', '1440x900'], ['laptop', '1280x800']]) {
  const { page, log } = await openContext(browser, { viewport: vp });
  const row = async (id, fn) => { const r = { _m: mark(log) };
    try { await fn(r); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await page.screenshot({ path: `${out}/${id}_${vp}.png` }).catch(() => {});
    Object.assign(r, since(log, r._m)); delete r._m; const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
    r.rag = r.error || dirty || r.rag === 'FAIL' ? 'FAIL' : 'PASS'; r.id = id; r.vp = tag; rows.push(r); save(); console.log(r.rag, id, tag, r.detail || r.error || ''); };
  const home = async () => { await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 8000); };
  await row('R01', async (r) => { await home();
    const nav = page.locator('nav a:visible, nav button:visible, aside a:visible, aside button:visible, [role=tab]:visible');
    const names = []; for (let i = 0; i < await nav.count(); i++) { const t = ((await nav.nth(i).innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ').slice(0, 30); if (t) names.push(t); }
    r.tabCount = names.length; r.detail = `side tabs ${names.length}: ${names.join(' | ')}`; r.rag = names.length >= 1 && names.length <= MAX_TABS ? 'PASS' : 'FAIL'; });
  await row('R02', async (r) => { await home();
    const top = await page.evaluate(() => { const els = [...document.querySelectorAll('header, [role=banner], [class*=header], [class*=topbar], [class*=top-bar]')].filter((e) => e.getBoundingClientRect().top < 120);
      const t = els.map((e) => e.innerText).join(' \n ') || document.body.innerText.slice(0, 400); return t.replace(/\s+/g, ' ').slice(0, 400); });
    const user = await page.locator('header :text-matches("@|user|profile|account", "i"), [class*=avatar], [class*=user], [data-user]').first().isVisible().catch(() => false);
    r.detail = `top area "${top.slice(0, 200)}"; money in top ${MONEY.test(top)}; user element visible ${user}`; r.rag = MONEY.test(top) && user ? 'PASS' : 'FAIL'; });
  await row('R03', async (r) => { await home();
    const nav = page.locator('nav a:visible, aside a:visible, nav button:visible, aside button:visible').filter({ hasText: /genie|chat|ask/i }).first(); if (await nav.count()) { await nav.click().catch(() => {}); await settle(page, 3000); }
    const box = page.locator('textarea:visible, input[type=text]:visible, [contenteditable=true]:visible').last(); await box.waitFor({ timeout: 15000 });
    const before = await page.locator('button:visible, li:visible, table:visible, svg:visible, canvas:visible').count();
    await box.fill('Show the top 5 items by business gain with a comparison chart'); await box.press('Enter'); await settle(page, 45000);
    const rich = await page.evaluate(() => ({ buttons: document.querySelectorAll('[class*=message] button, [class*=chat] button, [class*=answer] button').length, lists: document.querySelectorAll('[class*=message] li, [class*=chat] li, [class*=answer] li, [class*=message] table, [class*=chat] table').length, graphs: document.querySelectorAll('[class*=message] svg, [class*=chat] svg, [class*=answer] svg, [class*=message] canvas, [class*=chat] canvas').length }));
    r.detail = `rich elements in chat: buttons ${rich.buttons}, lists/tables ${rich.lists}, graphs ${rich.graphs}; page elements before ${before}`; r.rag = rich.buttons + rich.lists + rich.graphs > 0 ? 'PASS' : 'FAIL'; });
  await row('R04', async (r) => { await home(); let t = await page.locator('body').innerText();
    if (!/leaderboard|ranking|score|points|streak/i.test(t)) { const l = page.locator('a:visible, button:visible').filter({ hasText: /leaderboard|ranking|score|points|team/i }).first(); if (await l.count()) { await l.click().catch(() => {}); await settle(page, 3000); t = await page.locator('body').innerText(); } }
    const m = /leaderboard|ranking|score|points|streak/i.exec(t); const names = (t.match(/\b\d+\s*(pts|points)\b/gi) || []).length;
    r.detail = `gamification text ${m ? JSON.stringify(m[0]) : 'none'}; point values ${names}`; r.rag = m ? 'PASS' : 'FAIL'; });
  await row('R05', async (r) => { await home();
    const rec = page.locator('tbody tr:has-text("resolved"), [data-record]:has-text("resolved"), [class*=card]:has-text("resolved"), li:has-text("resolved")');
    const n = await rec.count(); if (!n) { r.detail = 'no resolved record visible'; r.rag = 'FAIL'; return; }
    const withGain = []; for (let i = 0; i < Math.min(n, 5); i++) withGain.push(MONEY.test(await rec.nth(i).innerText()));
    await rec.first().click().catch(() => {}); await settle(page, 2500); const t = await page.locator('body').innerText();
    r.detail = `resolved records ${n}; first 5 show gain ${JSON.stringify(withGain)}; detail view shows gain ${MONEY.test(t)}`; r.rag = withGain.length && withGain.every(Boolean) ? 'PASS' : 'FAIL'; });
  await page.context().close();
}
await browser.close();
