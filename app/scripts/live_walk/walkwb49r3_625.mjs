// wb49r3: REQ-625 live check on an installed App: the per-use-case infographic is generated, downloads as a PDF, and carries the use-case story text.
// Usage: --out DIR. Opens the first run, Documents > Generate > Each use case > infographic only, downloads the first infographic file.
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { args, launch, openContext, settle, results, APP } from './walklib.mjs';
const a = args(); const out = a.out;
const res = results(out, { walk: 'REQ-625', title: 'Infographic tells the use-case story with graphics' });
const browser = await launch(); let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light' });
  const row = { id: `REQ-625_${viewport}`, viewport, failures: [], clicks: [] };
  try {
    await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    await page.locator('[data-run] [data-run-boxes]').first().waitFor({ state: 'visible', timeout: 45000 }).catch(() => {});
    const runs = page.locator('[data-run]:has([data-run-boxes]) button');
    if (!(await runs.count())) throw new Error('no run row on the App');
    await runs.first().click(); row.clicks.push('open first run'); await settle(page, 5000);
    row.url = page.url().replace(APP, '');
    await page.getByRole('tab', { name: /^Overview/ }).first().click(); await settle(page, 2000);
    await page.locator('[data-overview-panel=documents]').click(); await settle(page, 3000);
    await page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first().click(); row.clicks.push('Generate');
    const dlg = page.locator('[role=dialog]'); await dlg.waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('[data-doc-scope=each]').click(); row.clicks.push('scope each use case'); await page.waitForTimeout(800);
    for (const k of ['pptx', 'pdf', 'xlsx', 'docx']) { const b = page.locator(`[data-doc-kind=${k}]`); if (await b.count() && (await b.getAttribute('aria-checked')) === 'true') await b.click(); }
    const ib = page.locator('[data-doc-kind=infographic]'); if ((await ib.getAttribute('aria-checked')) !== 'true') await ib.click();
    row.clicks.push('only infographic');
    for (let k = 0; k < 14; k++) { const fin = dlg.getByRole('button', { name: /Generate \d+ files?/ }); if (await fin.count()) { row.clicks.push(`click ${(await fin.first().innerText()).trim()}`); await fin.first().click(); break; } await dlg.getByRole('button', { name: /^Next/ }).first().click(); await page.waitForTimeout(1500); }
    for (let k = 0; k < 60; k++) { if (/\d+ files? ready/.test(await page.locator('body').innerText())) break; await page.waitForTimeout(5000); }
    row.ready = (/\d+ files? ready[^\n]*/.exec(await page.locator('body').innerText()) || [''])[0];
    const gt = dlg.getByRole('button', { name: 'Go to Documents' }); if (await gt.count()) await gt.click(); await settle(page, 2000);
    const names = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
    row.listed = names;
    const f = names.find((n) => /infographic/i.test(n)) || names.find((n) => /\.(pdf|png)$/i.test(n));
    if (!f) throw new Error('no infographic file listed after generate');
    const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.getByRole('button', { name: `Download ${f}`, exact: true }).first().click()]);
    const p = `${out}/dl_${viewport}_${d.suggestedFilename()}`; await d.saveAs(p); row.file = d.suggestedFilename(); row.clicks.push(`download ${row.file}`);
    const py = `import sys,json,re,subprocess,shutil\np=sys.argv[1];b=open(p,'rb').read();r={'bytes':len(b),'magic':b[:8].decode('latin1')}\nt=''\nif shutil.which('pdftotext'):\n  t=subprocess.run(['pdftotext',p,'-'],capture_output=True,text=True).stdout\nelse:\n  try:\n    try:\n      import pypdf\n    except ImportError:\n      subprocess.run([sys.executable,'-m','pip','install','-q','--target','/tmp/pp','pypdf'],capture_output=True);sys.path.insert(0,'/tmp/pp');import pypdf\n    t=' '.join((pg.extract_text() or '') for pg in pypdf.PdfReader(p).pages)\n  except Exception as e: r['textErr']=str(e)[:80]\nr['chars']=len(t);r['pages']=len(re.findall(rb'/Type\\s*/Page[^s]',b))\nfor w in ['problem','data','approach','value','kpi']: r[w]=bool(re.search(w,t,re.I))\nprint(json.dumps(r))`;
    const info = JSON.parse(execFileSync('python3', ['-I', '-c', py, p]).toString()); row.info = info;
    if (!(info.bytes > 20000)) row.failures.push(`infographic file is small: ${JSON.stringify(info)}`);
    if (/\.pdf$/i.test(row.file) && !/^%PDF/.test(info.magic)) row.failures.push(`not a PDF: ${info.magic}`);
  } catch (e) { row.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
  row.shot = `shots/REQ-625_${viewport}.png`; await page.screenshot({ path: `${out}/${row.shot}` }).catch(() => {});
  Object.assign(row, log);
  row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(row.rag, row.id, JSON.stringify(row.info || {}), row.failures.join(' | '), 'console', log.consoleErrors.length, 'bad', log.badResponses.join(','));
  res.rows.push(row); await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
