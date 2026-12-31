// c104w30r4s side App walk: REQ-259 (Genie Agent answers from its implement-scope table) and REQ-257 surface scan (Screen tabs, Merge tab, Unmerge, Reopen, publish lines).
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, APP, settle, mark, since } from './walklib.mjs';
const a = args(); const VP = a.viewport || 'desktop'; const out = a.out;
const browser = await launch(); const { page, log } = await openContext(browser, { viewport: VP, theme: 'light' });
const rows = []; const row = (id, verdict, note) => { rows.push({ id: `${id}_${VP}`, verdict, note }); writeFileSync(`${out}/results_${VP}.json`, JSON.stringify({ rows, log }, null, 1)); console.log(id, VP, verdict, note); };
await page.goto(APP + '/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 5000);
// REQ-259: ask the Genie Agent through Ask Genie
{
  const m = mark(log); let v = 'PASS'; let note = 'asked "How many duplicate customer records are there?" in Ask Genie';
  try {
    const box = page.getByPlaceholder('Ask about the data in this use case'); await box.fill('How many duplicate customer records are there?'); await box.press('Enter');
    await page.waitForTimeout(90000);
    const txt = await page.evaluate(() => document.body.innerText);
    note += `; reply tail: ${txt.slice(-500).replace(/\s+/g, ' ')}`;
    if (/TABLE_OR_VIEW_NOT_FOUND|not found|could not|cannot find|unable/i.test(txt.slice(txt.indexOf('How many duplicate customer records are there?', 200)))) v = 'FAIL';
  } catch (e) { v = 'FAIL'; note += `; ${String(e.message).slice(0, 200)}`; }
  await page.screenshot({ path: `${out}/shots/REQ-259_${VP}.png` }).catch(() => {});
  const d = since(log, m); if (d.consoleErrors.length + d.pageErrors.length + d.badResponses.length + d.failedRequests.length) { v = 'FAIL'; note += ` ${JSON.stringify(d)}`; }
  row('REQ-259', v, note);
}
// REQ-257 scan: Screen mode tabs and controls
{
  const m = mark(log); let note = '';
  try {
    await page.getByText('Screen', { exact: true }).first().click(); await settle(page, 5000);
    const snap = await page.evaluate(() => ({ text: document.body.innerText.slice(0, 1800), controls: [...document.querySelectorAll('button,[role=tab],a')].map((e) => (e.innerText || e.getAttribute('aria-label') || '').trim()).filter(Boolean).slice(0, 80) }));
    note = JSON.stringify(snap).slice(0, 2500);
    await page.screenshot({ path: `${out}/shots/REQ-257_screen_${VP}.png` });
  } catch (e) { note = String(e.message).slice(0, 200); }
  writeFileSync(`${out}/scan_${VP}.txt`, note); row('REQ-257scan', 'SCAN', note.slice(0, 1200));
}
await browser.close();
