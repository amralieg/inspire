// wkc3b probe 2: the work list of the generated MVP App: status chips, row selection, bulk bar, Unmerge controls.
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'wkc3b-probe2' });
const browser = await launch();
const { page, log } = await openContext(browser, { viewport: a.vp || 'desktop', theme: 'light' });
const snap = async (id) => {
  await settle(page, 2500);
  const t = (await page.locator('body').innerText()).replace(/\n+/g, ' / ');
  const i = t.indexOf('Open / Merge');
  res.rows.push({ id, list: t.slice(Math.max(0, i), Math.max(0, i) + 1800),
    checkboxes: await page.locator('input[type=checkbox]').count(), bulk: await page.locator('[data-bulk]').evaluateAll((e) => e.map((x) => x.getAttribute('data-bulk') + ':' + x.innerText.trim())),
    unmerge: await page.locator('[data-unmerge]').count(), undoClose: await page.locator('[data-undo-close]').count(),
    btns: (await page.getByRole('button').allInnerTexts()).map((s) => s.trim().replace(/\s+/g, ' ')).filter((s) => s && !/^(All|Ask Genie)$/.test(s)).slice(0, 60) });
  await page.screenshot({ path: `${out}/shots/${id}.png`, fullPage: true }).catch(() => {}); res.save();
};
await page.goto(`${APP}/#/ai001uc001/work`, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(8000);
await snap('work');
await page.getByRole('button', { name: /^All records$/ }).first().click().catch(() => {});
await snap('allrecords');
await page.getByRole('button', { name: /^Merge\b/ }).first().click().catch(() => {});
await snap('mergechip');
res.rows.push({ id: 'log', ...log }); res.save();
await browser.close();
