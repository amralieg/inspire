// REQ-622 live check on an installed App (REQ-656): the Excel export has a styled header, set widths, a frozen header row and an autofilter over every column, 15-20 columns.
// Real run, not the read-only demo (the demo generates no files). Same sheet checks as walk622.mjs.
// Usage: --out DIR (App from walklib). Opens the first run, reuses an existing .xlsx in Documents or generates the overall workbook, downloads it, inspects hyperlinks.
import { writeFileSync, readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { args, launch, openContext, settle, results, APP, openCompletedRun } from './walklib.mjs';
const PY = `
import zipfile,re,sys,json
z=zipfile.ZipFile(sys.argv[1]); names=z.namelist()
ss=[re.sub(r'<[^>]+>','',s) for s in re.findall(r'<si>(.*?)</si>',z.read('xl/sharedStrings.xml').decode(),re.S)] if 'xl/sharedStrings.xml' in names else []
wb=z.read('xl/workbook.xml').decode(); sheets=re.findall(r'<sheet [^>]*name="([^"]+)"',wb)
st=z.read('xl/styles.xml').decode()
fonts=re.findall(r'<font>.*?</font>|<font/>',re.search(r'<fonts.*?</fonts>',st,re.S).group(0),re.S)
fills=re.findall(r'<fill>.*?</fill>',re.search(r'<fills.*?</fills>',st,re.S).group(0),re.S)
xfs=re.findall(r'<xf [^>]*?(?:/>|>.*?</xf>)',re.search(r'<cellXfs.*?</cellXfs>',st,re.S).group(0),re.S)
def sty(i):
    x=xfs[i]; f=int(re.search(r'fontId="(\\d+)"',x).group(1)); fl=int(re.search(r'fillId="(\\d+)"',x).group(1))
    return {'bold':'<b/>' in fonts[f] or '<b ' in fonts[f],'fill':fl>=2}
out={'sheets':sheets}
for i,n in enumerate(sheets,1):
    x=z.read('xl/worksheets/sheet%d.xml'%i).decode()
    row1=re.search(r'<row[^>]*r="1"[^>]*>(.*?)</row>',x,re.S); hs=[]; hst=[]
    if row1:
        for m in re.finditer(r'<c ([^>]*?)(?:/>|>(.*?)</c>)',row1.group(1),re.S):
            v=re.search(r'<v>(.*?)</v>',m.group(2) or ''); t=re.search(r't="(\\w+)"',m.group(1)); s=re.search(r' s="(\\d+)"|^s="(\\d+)"',m.group(1))
            if v: hs.append(ss[int(v.group(1))] if t and t.group(1)=='s' else v.group(1))
            if s: hst.append(sty(int(s.group(1) or s.group(2))))
    cols=[(float(w)) for w in re.findall(r'<col [^>]*?width="([\\d.]+)"',x)]
    pane=re.search(r'<pane [^>]*>',x); af=re.search(r'<autoFilter [^>]*ref="([^"]+)"',x)
    out[n]={'headers':hs,'headerStyles':hst,'widths':cols,'pane':pane.group(0) if pane else None,'autoFilter':af.group(1) if af else None,'rows':len(re.findall(r'<row ',x))}
print(json.dumps(out))
`;
const colNum = (s) => [...s.replace(/\d+/g, '')].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);
const a = args(); const out = a.out;
const res = results(out, { walk: 'REQ-622', title: 'Excel export: styled header, widths, frozen pane, autofilter on every column, 15-20 columns' });
const browser = await launch(); let red = 0;
for (const viewport of ['desktop', 'laptop']) {
  const { context, page, log } = await openContext(browser, { viewport, theme: 'light', acceptDownloads: true });
  const row = { id: `REQ-622_${viewport}`, viewport, failures: [] };
  try {
    await page.goto(`${APP}/#/start`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    await page.locator('[data-run] [data-run-boxes]').first().waitFor({ state: 'visible', timeout: 45000 }).catch(() => {});
    Object.assign(row, await openCompletedRun(page)); row.clicks = [...(row.clicks || []), 'open first completed run'];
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
    const info = JSON.parse(execFileSync('python3', ['-I', '-c', PY, p], { encoding: 'utf8' }));
    row.sheet = info; const sh = info[info.sheets?.[0]] || {}; const n = (sh.headers || []).length;
    const bad = [];
    if (!(n >= 15 && n <= 20)) bad.push(`columns ${n}, wanted 15-20`);
    if (!((sh.headerStyles || []).length === n && sh.headerStyles.every((h) => h.bold && h.fill))) bad.push(`header style not bold+filled on every header cell: ${JSON.stringify(sh.headerStyles)}`);
    if (!((sh.widths || []).length >= 1 && sh.widths.every((w) => w > 0))) bad.push(`no column widths: ${sh.widths}`);
    if (!(/state="frozen"/.test(sh.pane || '') && /ySplit="1"/.test(sh.pane || ''))) bad.push(`header row not frozen: ${sh.pane}`);
    const mm = /^([A-Z]+)\d+:([A-Z]+)\d+$/.exec(sh.autoFilter || '');
    if (!(mm && colNum(mm[1]) === 1 && colNum(mm[2]) === n)) bad.push(`autofilter ${sh.autoFilter} does not span all ${n} columns`);
    row.failures.push(...bad);
  } catch (e) { row.failures.push(String(e.message).split('\n')[0].slice(0, 300)); }
  row.shot = `shots/REQ-622_${viewport}.png`; await page.screenshot({ path: `${out}/${row.shot}` }).catch(() => {});
  Object.assign(row, log);
  row.rag = !row.failures.length && !log.consoleErrors.length && !log.pageErrors.length && !log.badResponses.length ? 'PASS' : 'FAIL';
  if (row.rag !== 'PASS') red++;
  console.log(row.rag, row.id, JSON.stringify(row.sheet ? { cols: (row.sheet[row.sheet.sheets[0]] || {}).headers?.length } : {}), row.failures.join(' | '), 'console', log.consoleErrors.length, 'bad', log.badResponses.join(','));
  res.rows.push(row); await context.close();
}
await browser.close(); res.save(); process.exit(red ? 1 : 0);
