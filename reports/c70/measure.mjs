// REQ-102 live check: the value wizard's Measure step offers fixed amount, equation over columns, a data column, or a vibe sentence. Read only: never Accept.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const S = a.session; const uc = a.uc;
const res = results(out, { walk: 'measure', session: S });
const browser = await launch(); const ctx = await openContext(browser, { viewport: 'desktop', theme: 'light' }); const { page, log } = ctx;
const m = mark(log); const r = { id: 'F102_measure', title: 'REQ-102 Measure step options' };
try {
  await page.goto(`${APP}/#/review/${S}`, { waitUntil: 'domcontentloaded' }); await settle(page, 5000);
  const row = page.locator('div, li, article').filter({ has: page.getByRole('checkbox', { name: `Select ${uc}`, exact: true }) }).filter({ has: page.getByRole('button', { name: /Build MVP/ }) }).last();
  await row.getByRole('button', { name: /Edit value|Calculate value/ }).first().click();
  const dlg = page.locator('[role=dialog]').last(); await dlg.waitFor({ timeout: 20000 });
  await dlg.getByRole('button', { name: /^Recalculate$/ }).click(); await page.waitForTimeout(3000);
  const texts = [];
  for (let k = 0; k < 10; k++) {
    const t = await dlg.innerText(); texts.push(`--- step ${k}\n${t}`);
    await page.screenshot({ path: `${out}/shots/F102_step${k}.png` }).catch(() => {});
    if (/^Accept and save$/m.test(t) || !(await dlg.getByRole('button', { name: /^Next/ }).count())) break;
    const n = dlg.getByRole('button', { name: /^Next/ }).first();
    for (let w = 0; w < 40 && (await n.isDisabled()); w++) await page.waitForTimeout(3000);
    await n.click(); await page.waitForTimeout(2500);
  }
  const all = texts.join('\n'); writeFileSync(`${out}/measure_steps.txt`, all);
  const has = { fixed: /fixed/i.test(all), equation: /equation|formula/i.test(all), column: /column|from the data|figure/i.test(all), vibe: /vibe|in your own words|describe/i.test(all), lost: /cost of losing|losing the opportunity/i.test(all) };
  r.has = has; r.rag = has.fixed && has.equation && has.column && has.vibe ? 'PASS' : 'AMBER';
} catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
Object.assign(r, since(log, m)); r.rag = r.error || r.consoleErrors.length || r.badResponses.length ? 'FAIL' : r.rag;
res.rows.push(r); res.save(); console.log(r.rag, JSON.stringify(r.has || r.error)); await browser.close();
