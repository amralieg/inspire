// REQ-330 (Ask Genie answer: headers match columns, one table, no "Asked Genie:" text) on a built Agentic App.
// Usage: --mvp-url <built App URL> --hash <built index-*.js> [--question "..."] ; runs both viewports (1440x900, 1280x800), one shot per viewport named REQ-330_<vp>.png.
// Own file; the walk token reaches the built App the same way it reaches the Inspire App.
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';

import { checkHash, openGeniePanel, proseText, answerStable, servedAssets, checkAnswer } from './walk330Checks.mjs';
export { checkAnswer };
export const SCREENS = ['desktop', 'laptop'];

async function readAnswer(page) {
  return page.evaluate(() => {
    const log = document.querySelector('[role=log][aria-label="Genie conversation"]');
    const msgs = log ? [...log.querySelectorAll('.msg, [class*=msg]')] : [];
    const last = (msgs.length ? msgs[msgs.length - 1] : log) || document.body;
    const tables = [...(log || document).querySelectorAll('table')];
    const t = tables[tables.length - 1];
    return {
      text: (log || document.body).innerText,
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
  let hashFailures = [];
  for (const viewport of SCREENS) {
    const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
    const row = { id: `REQ-330_${viewport}`, viewport, title: 'Ask answer: headers match columns, one table, no Asked Genie text' };
    const m = mark(log);
    const seenJs = []; page.on('response', (r) => { if (/\.js(\?|$)/.test(r.url())) seenJs.push(r.url()); });
    try {
      await page.goto(a['mvp-url'], { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
      const h = checkHash((await servedAssets(page, seenJs)).join(' '), a.hash); row.served = h.served; row.scripts = [...new Set(seenJs.map((u) => u.split('/').slice(-2).join('/')))].slice(0, 20); hashFailures = h.failures;
      await openGeniePanel(page, settle);
      const pick = page.locator('[aria-label="Use cases with a Genie Agent"] button').first();
      if (await pick.count()) { await pick.click(); await settle(page, 1500); }
      const input = page.locator('aside[aria-label="Ask Genie"] input').first();
      await input.fill(question);
      await page.getByRole('button', { name: 'Send' }).click();
      let ans = await readAnswer(page);
      for (let k = 0; k < 40; k++) { await page.waitForTimeout(3000); const r = await readAnswer(page); const done = answerStable(ans, r) || /could not|error/i.test(r.last); ans = r; if (done) break; }
      row.answer = { headers: ans.headers, rowCells: ans.rowCells, tables: ans.tables, last: ans.last };
      row.failures = [...hashFailures, ...checkAnswer({ ...ans, text: proseText(ans.text, ans.tableTexts) })];
    } catch (e) { row.failures = [`harness: ${String(e.message).split('\n')[0].slice(0, 300)}`]; }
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
