// Generated-App deep walk (REQ-445/REQ-800) as the walk SP: --url <app url>. Per viewport: open, mission, tabs, a decision click, Genie question, numbers.
import { writeFileSync, appendFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';
const a = args(); const out = a.out; const url = a.url.replace(/\/$/, '');
const res = results(out, { walk: 'app-goals', url });
const note = (m) => { const l = `[${new Date().toISOString().slice(11, 19)}] ${m}`; console.log(l); appendFileSync(`${out}/walk.notes`, l + '\n'); };
const browser = await launch();
for (const vp of (a.vps||'desktop').split(',')) {
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' }); const { page, log } = ctx; const bad = [];
  page.on('response', (r) => { if (r.status() >= 400 && r.url().includes(new URL(url).host)) bad.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  const text = () => page.locator('body').innerText();
  const row = async (id, title, fn) => {
    const m = mark(log); const b0 = bad.length; const r = { id, title, viewport: vp }; const t0 = Date.now();
    try { Object.assign(r, (await fn()) || {}); } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, 800); r.shot = `shots/${id}_${vp}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    Object.assign(r, since(log, m)); r.bad4xx = bad.slice(b0);
    r.rag = r.error || r.consoleErrors.length || r.pageErrors.length || r.bad4xx.length ? 'FAIL' : (r.rag || 'PASS');
    r.seconds = Math.round((Date.now() - t0) / 1000); res.rows.push(r); res.save(); note(`${r.rag} ${id} ${vp} ${r.error || ''} bad=${r.bad4xx} con=${r.consoleErrors.length}`);
  };
  await row('G01_open', 'Open generated App', async () => { const r = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 }); await settle(page, 6000); const t = await text(); writeFileSync(`${out}/home_${vp}.txt`, t);
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href*=css]')].map((e) => e.src || e.href).join('|'));
    return { status: r.status(), assets: assets.slice(0, 300), mission: /YOUR MISSION/.test(t) }; });
  await row('G02_mission', 'Mission and 3 steps visible', async () => { const t = await text(); const ok = /YOUR MISSION/.test(t) && /See what needs a decision/.test(t); return { rag: ok ? 'PASS' : 'FAIL', error: ok ? undefined : 'mission missing' }; });
  await row('G03_numbers', 'Key numbers show data', async () => { await page.getByRole('button', { name: /^Screen$/ }).first().click({ timeout: 5000 }).catch(() => {}); await settle(page, 2500); const t = await text(); writeFileSync(`${out}/screen_${vp}.txt`, t);
    const m = t.match(/Formats to decide\s*\n?\s*(\d+)/); const n = m ? Number(m[1]) : null; return { formats: n, rag: n > 0 ? 'PASS' : 'FAIL', error: n > 0 ? undefined : 'no formats number' }; });
  await row('G04_work', 'Decide the first open record in the card', async () => {
    const card = page.locator('div,section,article').filter({ hasText: /Item 1 of/ }).last(); await card.scrollIntoViewIfNeeded().catch(() => {}); await settle(page, 1500);
    const btns = await page.evaluate(() => { const c = [...document.querySelectorAll('div,section,article')].filter((e) => /Item 1 of/.test(e.innerText)).pop(); return c ? [...c.querySelectorAll('button')].filter((e) => e.offsetParent).map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)).filter(Boolean) : []; });
    writeFileSync(`${out}/card_buttons_${vp}.txt`, btns.join('\n')); writeFileSync(`${out}/card_${vp}.txt`, await card.innerText().catch(() => ''));
    await page.screenshot({ path: `${out}/shots/G04_card_${vp}.png` }).catch(() => {});
    const pick = btns.find((b) => /approve|accept|fund|prior|confirm|done|resolve|decide|start|fix/i.test(b));
    if (!pick) return { rag: 'FAIL', error: 'no decision button in card: ' + btns.join(',') };
    await card.getByRole('button', { name: pick }).first().click({ timeout: 8000 }); await settle(page, 3000); return { clicked: pick, buttons: btns.join(',') }; });
  await row('G05_genie', 'Ask Genie a question and get an answer', async () => {
    await page.getByRole('button', { name: /^Genie$/ }).first().click({ timeout: 5000 }).catch(() => {}); await settle(page, 1500);
    const q = page.getByText('What is the attendance bridge for the top event format?').first();
    if (await q.count()) await q.click({ timeout: 5000 }); else { const box = page.locator('textarea,input[type=text]').last(); await box.fill('Which event format has the most attendance?'); await box.press('Enter'); }
    const t0 = Date.now(); let ans = ''; while (Date.now() - t0 < 180000) { await page.waitForTimeout(5000); const t = await text(); if (!/Reading your question|so far: answers usually/.test(t)) { ans = t; break; } }
    writeFileSync(`${out}/genie_${vp}.txt`, ans || await text()); const done = !!ans; const err = /error|could not|unable|failed/i.test(ans.slice(-600));
    return { waitedSec: Math.round((Date.now() - t0) / 1000), rag: done && !err ? 'PASS' : 'FAIL', error: done ? (err ? 'answer looks like an error' : undefined) : 'no Genie answer in 180 s' }; });
  await row('G06_value', 'Value so far reflects the decision', async () => { const t = await text(); const m = t.match(/(\$[\d.,]+\w*) so far/); writeFileSync(`${out}/value_${vp}.txt`, t.slice(0, 1500)); return { value: m && m[1], rag: m && m[1] !== '$0' ? 'PASS' : 'FAIL', error: m && m[1] !== '$0' ? undefined : 'value still $0 so far' }; });
  await ctx.page.context().close().catch(() => {});
}
res.save(); await browser.close(); process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
