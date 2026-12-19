// REQ-538 live walk: the Review page "Help me choose" wizard on an installed build.
// Usage: walk538.mjs <name> -- --session <id> --sqlN <non-archived use case count from SQL> (viewports 1440x900 and 1280x800)
// Rows (per viewport): H01 button + wizard opens with the counter at the page's own count (= SQL count); H02 each answer lowers the counter and the trail shows it;
// H03 Done lists exactly the counted use cases under a "Picked for you" banner; H04 Start over reopens the wizard, Escape leaves the list unchanged; H05 Show all use cases restores every row.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { UC_SELECT } from './walkpick.mjs';

const a = args();
const out = a.out;
const session = a.session;
const sqlN = Number(a.sqlN);
if (!session || !sqlN) throw new Error('--session and --sqlN required');
const res = results(out, { walk: 'walk538', session, sqlN });
const browser = await launch();
const rowCount = (page) => page.getByRole('checkbox', { name: UC_SELECT }).count();
const counter = (page) => page.locator('[data-help-count]').first().evaluate((e) => Number(e.getAttribute('data-help-target')));

for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx;
  await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await settle(page, 4000);
  await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
  const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href*=assets]')].map((e) => (e.src || e.href).split('/').pop()).filter(Boolean));
  async function row(id, title, fn) {
    const m = mark(log); const r = { id, title, viewport, rag: 'PASS' };
    try { Object.assign(r, (await fn()) || {}); } catch (e) { r.rag = 'FAIL'; r.error = String(e.message).split('\n')[0].slice(0, 300); }
    await settle(page, 600);
    r.shot = `shots/${id}_${viewport}.png`;
    await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
    const own = since(log, m); Object.assign(r, own, { assets });
    if (own.consoleErrors.length || own.pageErrors.length || own.badResponses.length) r.rag = 'FAIL';
    res.rows.push(r); res.save();
    console.log(`${id} ${viewport} ${r.rag} ${r.error || ''}`);
  }
  let total = 0; const counts = []; let picked = 0; let trail = '';
  await row('H01_open', 'Help me choose opens; counter equals the page count and the SQL count', async () => {
    total = await rowCount(page);
    await page.getByRole('button', { name: /Help me choose/ }).click();
    await page.locator('[data-help-body]').waitFor();
    await page.waitForTimeout(1500); // the counter counts up from 0
    const c = await counter(page);
    const ok = c === total && total === sqlN;
    return { rag: ok ? 'PASS' : 'FAIL', pageRows: total, counter: c, sql: sqlN, title: await page.locator('legend').first().innerText() };
  });
  await row('H02_narrow', 'Each answer lowers the counter; the trail shows each step', async () => {
    let last = total; counts.push(total);
    for (let step = 0; step < 6; step++) {
      const legend = await page.locator('legend').count();
      if (!legend) break;
      const opts = page.locator('[data-help-option]:not([disabled])');
      const n = await opts.count(); let hit = false;
      for (let i = 0; i < n; i++) { // an option that leaves fewer than the current count and at least one
        const o = opts.nth(i); const label = await o.getAttribute('data-help-option');
        const cnt = Number((await o.locator('span').last().innerText()).trim()); // label and count are adjacent spans with no whitespace between them
        if (cnt >= 1 && cnt < last) { await o.click(); hit = true; counts.push({ label, optionCount: cnt }); break; }
      }
      if (!hit) { counts.push({ noNarrowingOption: (await opts.evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()))), disabledOptions: await page.locator('[data-help-option][disabled]').count(), title: await page.locator('legend').first().innerText() }); const skip = page.locator('[data-help-skip]'); if (await skip.isEnabled().catch(() => false)) { await skip.click(); await page.waitForTimeout(400); continue; } break; }
      await page.waitForTimeout(1500);
      const c = await counter(page); counts.push({ counter: c });
      if (!(c < last)) throw new Error(`counter did not fall: ${last} -> ${c}`);
      last = c;
      const nextBtn = page.getByRole('button', { name: /^Next$/ });
      if (await nextBtn.isVisible().catch(() => false) && await nextBtn.isEnabled().catch(() => false)) await nextBtn.click();
      await page.waitForTimeout(500);
    }
    picked = await counter(page); trail = await page.locator('[data-help-trail]').innerText();
    return { rag: picked < total && trail.includes('→') ? 'PASS' : 'FAIL', fromTo: `${total} -> ${picked}`, trail, steps: JSON.stringify(counts) };
  });
  await row('H03_done', 'Done shows exactly the counted use cases under a Picked for you banner', async () => {
    await page.locator('[data-help-done]').click();
    await page.waitForTimeout(1500);
    const banner = await page.getByText(/Picked for you: \d+ of \d+/).first().innerText();
    const rows = await rowCount(page);
    return { rag: rows === picked && banner.includes(`${picked} of ${total}`) ? 'PASS' : 'FAIL', banner, rows, expected: picked };
  });
  await row('H04_startover', 'Start over reopens the wizard; Escape leaves the list unchanged', async () => {
    await page.getByRole('button', { name: 'Start over' }).click();
    await page.locator('[data-help-body]').waitFor();
    const open = await page.locator('[data-help-body]').count();
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);
    const closed = (await page.locator('[data-help-body]').count()) === 0;
    const rows = await rowCount(page);
    return { rag: open === 1 && closed && rows === picked ? 'PASS' : 'FAIL', open, closed, rows };
  });
  await row('H05_showall', 'Show all use cases restores every use case', async () => {
    await page.getByRole('button', { name: 'Show all use cases' }).click(); await page.waitForTimeout(800);
    const rows = await rowCount(page);
    return { rag: rows === total ? 'PASS' : 'FAIL', rows, expected: total };
  });
  await ctx.context.close();
}
res.save();
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
