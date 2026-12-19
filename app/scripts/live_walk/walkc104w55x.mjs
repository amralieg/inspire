// c104w55r3: REQ-623 live check on an installed App: the Excel export lists every use-case ID as a hyperlink to the App.
// Usage: --out DIR (App from walklib). Opens the first run, reuses an existing .xlsx in Documents or generates the overall workbook, downloads it, inspects hyperlinks.
import { writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'REQ-623', title: 'Excel export links use-case IDs to the App' });
const browser = await launch(); let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light', acceptDownloads: true });
  const row = { id: `REQ-623_${viewport}`, viewport, failures: [] };
  try {
    await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    await page.locator('[data-run] [data-run-boxes]').first().waitFor({ state: 'visible', timeout: 45000 }).catch(() => {});
    const runs = page.locator('[data-run]:has([data-run-boxes]) button');
    row.runRows = await runs.count();
    if (!row.runRows) throw new Error('no run row on the App');
    await runs.first().click(); await settle(page, 5000);
    row.url = page.url().replace(APP, '');
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
    await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
    await page.locator('[data-overview-documents]').first().waitFor({ state: 'visible', timeout: 30000 });
    let names = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
    row.listed = names;
    let x = names.find((n) => /\.xlsx$/i.test(n));
    if (!x) {
      await page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first().click(); await settle(page, 2000);
      const dlg = page.locator('[role=dialog]'); await dlg.waitFor({ state: 'visible', timeout: 20000 });
      for (const k of ['infographic', 'pptx', 'pdf', 'docx']) { const b = page.locator(`[data-doc-kind=${k}]`); if (await b.count() && (await b.getAttribute('aria-checked')) === 'true') await b.click(); }
      const xb = page.locator('[data-doc-kind=xlsx]'); if (await xb.count() && (await xb.getAttribute('aria-checked')) !== 'true') await xb.click();
      for (let k = 0; k < 14; k++) { const fin = dlg.getByRole('button', { name: /Generate \d+ files?/ }); if (await fin.count()) { await fin.first().click(); break; } await dlg.getByRole('button', { name: /^Next/ }).first().click(); await page.waitForTimeout(1500); }
      for (let k = 0; k < 50; k++) { if (/\d+ files? ready/.test(await page.locator('body').innerText())) break; await page.waitForTimeout(5000); }
      const gt = dlg.getByRole('button', { name: 'Go to Documents' }); if (await gt.count()) await gt.click(); await settle(page, 2000);
      names = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((y) => y.dataset.docFile)); x = names.find((n) => /\.xlsx$/i.test(n)); row.generated = true;
    }
    if (!x) throw new Error('no .xlsx in Documents after generate');
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.getByRole('button', { name: `Download ${x}`, exact: true }).first().click()]);
    const p = `${out}/dl_${viewport}.xlsx`; await d.saveAs(p);
    const py = `import zipfile,re,sys,json\nz=zipfile.ZipFile(sys.argv[1]);t=[];f=0\nfor n in z.namelist():\n  s=z.read(n).decode('utf8','ignore')\n  if n.endswith('.rels'): t+=re.findall(r'Target="(https?://[^"]+)"',s)\n  if n.startswith('xl/worksheets/sheet'): f+=len(re.findall(r'HYPERLINK\\(',s))\nprint(json.dumps({'targets':len(t),'app':sum(1 for u in t if sys.argv[2] in u),'formulas':f,'sample':t[:2]}))`;
    const info = JSON.parse(execFileSync('python3', ['-I', '-c', py, p, new URL(APP).host]).toString());
    row.links = info;
    if (!(info.app > 0 || info.formulas > 0)) row.failures.push(`workbook has no use-case hyperlink to the App: ${JSON.stringify(info)}`);
  } catch (e) { row.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
  row.shot = `shots/REQ-623_${viewport}.png`; await page.screenshot({ path: `${out}/${row.shot}` }).catch(() => {});
  Object.assign(row, log);
  row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(row.rag, row.id, JSON.stringify(row.links || {}), row.failures.join(' | '), 'console', log.consoleErrors.length, 'bad', log.badResponses.join(','));
  res.rows.push(row); await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
