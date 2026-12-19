// REQ-330 (Ask Genie answer: headers match columns, one table, no "Asked Genie:" text) on a built Agentic App.
// Usage: --mvp-url <built App URL> [--question "..."] ; runs both viewports (1440x900, 1280x800), one shot per viewport named REQ-330_<vp>.png.
// Own file; the walk token reaches the built App the same way it reaches the Inspire App.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
import { checkServed } from './servedAssets.mjs';

export const SCREENS = ['desktop', 'laptop'];

// Pure check over what the page shows (a node test can drive it): the answer region's text, header texts, row cell counts, table count.
export function checkAnswer({ text, headers, rowCells, tables }) {
  const failures = [];
  if (tables !== 1) failures.push(`expected one answer table, found ${tables}`);
  if (!headers.length) failures.push('answer table has no headers');
  if (rowCells.some((n) => n !== headers.length)) failures.push(`a row has ${rowCells.join('/')} cells for ${headers.length} headers`);
  if (/Asked Genie:/.test(text)) failures.push('answer text starts with internal wording "Asked Genie:"');
  if (/\t/.test(text)) failures.push('answer holds a tab-separated dump');
  return failures;
}

async function readAnswer(page) {
  return page.evaluate(() => {
    const log = document.querySelector('[role=log][aria-label="Genie conversation"]');
    const msgs = log ? [...log.querySelectorAll('.msg, [class*=msg]')] : [];
    const last = (msgs.length ? msgs[msgs.length - 1] : log) || document.body;
    const tables = [...(log || document).querySelectorAll('table')];
    const t = tables[tables.length - 1];
    return {
      // innerText of an HTML table separates cells with tabs; only text outside the tables can be a raw tab-separated dump.
      text: (() => { const c = (log || document.body).cloneNode(true); c.querySelectorAll('table').forEach((el) => el.remove()); return c.innerText ?? c.textContent; })(),
      tables: tables.length,
      headers: t ? [...t.querySelectorAll('thead th')].map((h) => h.innerText.trim()) : [],
      rowCells: t ? [...t.querySelectorAll('tbody tr')].map((r) => r.children.length) : [],
      last: last.innerText.slice(0, 300),
    };
  });
}

export async function run(argv = process.argv.slice(2)) {
  const a = args(argv);
  if (!a['mvp-url']) throw new Error('--mvp-url required');
  const question = a.question || 'Show the top 5 rows of the main table with every column';
  const res = results(a.out, { walk: 'ask330', mvp: a['mvp-url'] });
  const browser = await launch();
  let red = 0;
  for (const viewport of SCREENS) {
    const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
    const row = { id: `REQ-330_${viewport}`, viewport, title: 'Ask answer: headers match columns, one table, no Asked Genie text' };
    const m = mark(log);
    try {
      if (APP) {
        await page.goto(`${APP}/`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
        row.served = [...new Set((await page.content()).match(/index-[\w-]+\.js/g) || [])];
        row.servedFailures = checkServed(row.served, a.hash);
      }
      await page.goto(a['mvp-url'], { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
      // The panel opens from the Genie mode button; /Ask Genie/ would match the inline "Ask Genie about ..." popover buttons instead.
      const open = page.locator('button[data-mode="genie"]').first();
      if (await open.count()) { await open.click(); await settle(page, 2000); }
      const pick = page.locator('[aria-label="Use cases with a Genie Agent"] button').first();
      if (await pick.count()) { await pick.click(); await settle(page, 1500); }
      const aside = page.locator('aside[aria-label="Ask Genie"]').first();
      await aside.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
      const input = aside.locator('input[aria-label="Your question"]').first();
      if (!(await aside.count())) { row.failures = ['Ask Genie panel did not open after clicking an Ask Genie button']; throw new Error(row.failures[0]); }
      if (await input.isDisabled().catch(() => true)) {
        const why = await aside.innerText().then((t) => t.replace(/\s+/g, ' ').slice(0, 300)).catch(() => '');
        row.failures = [`Ask input disabled; panel says: ${why}`]; throw new Error(row.failures[0]);
      }
      await input.fill(question, { timeout: 20000 });
      await page.getByRole('button', { name: 'Send' }).click();
      for (let k = 0; k < 40; k++) { await page.waitForTimeout(3000); const r = await readAnswer(page); if (r.tables >= 1 || /could not|error/i.test(r.last)) break; }
      const ans = await readAnswer(page);
      row.answer = { headers: ans.headers, rowCells: ans.rowCells, tables: ans.tables, last: ans.last };
      row.failures = [...checkAnswer(ans), ...(row.servedFailures || [])];
    } catch (e) { if (!row.failures?.length) row.failures = [`harness:${String(e.message).split('\n')[0].slice(0, 300)}`]; }
    row.shot = `shots/REQ-330_${viewport}.png`;
    await page.screenshot({ path: `${a.out}/${row.shot}` }).catch(() => {});
    Object.assign(row, since(log, m));
    row.rag = !row.failures.length && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
    if (row.rag !== 'PASS') red++;
    console.log(`${row.rag} ${row.id} ${row.failures.join(' | ')} console=${row.consoleErrors.length} bad=${row.badResponses.join(',')}`);
    res.rows.push(row); res.save();
    await context.close();
  }
  await browser.close();
  process.exit(red ? 1 : 0);
}

if (process.argv[1] && process.argv[1].endsWith('walkask330.mjs')) run();
