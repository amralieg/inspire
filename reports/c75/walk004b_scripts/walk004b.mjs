// walk004b: REQ-004 Measure editor (value dialog > Your data > How the MVP measures it > Edit > Periods and statuses boxes). One row per viewport.
// --session ID (a finished Discover session; else the first review/monitor link on the home page)
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';

const a = args();
const out = a.out;
const res = results(out, { walk: 'walk004b' });
const browser = await launch();
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const text = (p) => p.locator('body').innerText();
const dlg = (p) => p.locator('[role=dialog]');

async function findSession(page) {
  if (a.session) return String(a.session);
  await page.goto(APP + '/#/home', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
  const gs = page.getByRole('button', { name: 'Get Started' }); if (await gs.count()) { await gs.first().click(); await settle(page, 3000); }
  const hrefs = await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((x) => x.getAttribute('href')));
  writeFileSync(`${out}/home_links.txt`, hrefs.join('\n') + '\n\n' + (await text(page)).slice(0, 3000));
  for (const h of hrefs) { const m = /#\/(?:review|monitor|results)\/(\d+)/.exec(h || ''); if (m) return m[1]; }
  return '';
}

for (const vp of ['desktop', 'laptop']) {
  const id = `REQ-004_${vp === 'desktop' ? '1440x900' : '1280x800'}`;
  const ctx = await openContext(browser, { viewport: vp, theme: 'light' });
  const { page, log } = ctx;
  const bodies = []; page.on('response', async (r) => { if (r.status() >= 400 && new URL(r.url()).host === new URL(APP).host) bodies.push(`${r.status()} ${new URL(r.url()).pathname}`); });
  const m0 = mark(log);
  const r = { id, viewport: vp, steps: [] };
  const step = (s) => { r.steps.push(s); note(`${id} ${s}`); };
  try {
    const session = await findSession(page); r.session = session; if (!session) throw new Error('no session found on the home page');
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 }); step('review list open');
    const btn = page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first();
    await btn.click(); await dlg(page).first().waitFor({ timeout: 20000 }); step(`clicked ${(await btn.getAttribute('aria-label')) || 'value button'}`);
    const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); step('clicked Recalculate'); }
    for (let k = 0; k < 10 && !(await page.locator('[data-measure-settings]').count()); k++) {
      const n = dlg(page).getByRole('button', { name: /^Next/ }).first();
      for (let w = 0; w < 40 && (await n.isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      await n.click(); await page.waitForTimeout(2500); step(`Next ${k + 1}`);
    }
    if (!(await page.locator('[data-measure-settings]').count())) throw new Error('How the MVP measures it never appeared');
    const card = page.locator('[data-option-card="edit"]');
    if (!(await card.isVisible())) await page.locator('[data-measure-settings] summary').click();
    await card.click(); await page.locator('[data-measure-editor]').waitFor({ timeout: 15000 }); step('Edit card clicked, Measure editor open');
    // decisions: currency, then periods and statuses (Next steps through them)
    for (let k = 0; k < 4 && !(await page.locator('[data-money-window]').count()); k++) {
      const nx = page.locator('[data-money-next]'); if (!(await nx.count())) break; await nx.click(); await page.waitForTimeout(1500); step('money Next');
    }
    const more = page.locator('[data-money-more]'); if (await more.count() && !(await more.evaluate((d) => d.open))) await more.locator('summary').click();
    const look = {};
    for (const sel of ['[data-money-window]', '[data-money-statuses]']) {
      const box = page.locator(sel); await box.waitFor({ timeout: 15000 });
      look[sel] = await box.evaluate((el) => { const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height), border: s.borderTopWidth + ' ' + s.borderTopStyle, bg: s.backgroundColor, visible: b.width > 0 && b.height > 0 }; });
    }
    await page.locator('[data-money-window]').fill('closed');
    await page.locator('[data-money-statuses]').fill('closed, paid'); await page.waitForTimeout(1500);
    r.look = look; r.sentence = (await page.locator('[data-money-sentence]').first().innerText().catch(() => '')).slice(0, 300);
    const typed = { window: await page.locator('[data-money-window]').inputValue(), statuses: await page.locator('[data-money-statuses]').inputValue() };
    r.typed = typed;
    const ok = Object.values(look).every((l) => l.visible && !/^0px/.test(l.border) && !/none/.test(l.border)) && typed.window === 'closed' && typed.statuses === 'closed, paid';
    r.rag = ok ? 'PASS' : 'FAIL'; if (!ok) r.error = 'a box is not visible with an edge, or typing did not stick';
    step(`boxes ${JSON.stringify(look)}`);
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); r.rag = 'FAIL'; writeFileSync(`${out}/fail_${id}.txt`, r.error + '\n' + (await text(page).catch(() => '')).slice(0, 2500)); }
  await settle(page, 800);
  r.shot = `shots/${id}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m0)); r.badBodies = bodies;
  if (r.consoleErrors.length || r.pageErrors.length || r.badResponses.length) { r.rag = 'FAIL'; r.cause = 'console/4xx-5xx in this row'; }
  res.rows.push(r); res.save(); note(`${r.rag} ${id}`);
  await ctx.context.close();
}
await browser.close();
process.exit(res.rows.some((x) => x.rag !== 'PASS') ? 1 : 0);
