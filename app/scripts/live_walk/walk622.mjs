// REQ-622: the Excel export is formatted: styled header row, set column widths, frozen header, autofilter over every column, 15-20 columns (REQ-656).
// Generates the Excel from the demo Review in the real dialog, saves the downloaded file next to the shots and reads its sheet XML. Rows REQ-622_<viewport>.
import { checks, main } from './rowwalk.mjs';
import { openDialog, assetsOf, DEMO } from './c104lib.mjs';
import { execFileSync } from 'node:child_process';
import { readFileSync, copyFileSync, mkdirSync } from 'node:fs';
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
export const spec = {
  id: 'REQ-622', title: 'Excel export: styled header, widths, frozen pane, autofilter on every column, 15-20 columns', route: () => DEMO,
  async steps(page, a) {
    a.assets = await assetsOf(page);
    const dialog = await openDialog(page);
    for (const k of ['PDF', 'PowerPoint', 'Word', 'Infographic']) { const cb = dialog.getByRole('checkbox', { name: new RegExp(k, 'i') }).first(); if (await cb.count() && await cb.isChecked().catch(() => false)) await cb.click().catch(() => {}); }
    for (let i = 0; i < 12; i += 1) { const g = dialog.getByRole('button', { name: /Generate \d+ files?/ }); if (await g.count()) break; await dialog.getByRole('button', { name: /^Next/ }).click(); }
    await dialog.getByRole('button', { name: /Generate \d+ files?/ }).click();
    const dl = page.getByRole('button', { name: /^Download .*\.xlsx/ }).first();
    // Diagnostics: wait for the run to settle, then log each file's state so a missing Download button names its cause (REQ-622).
    await page.getByText(/\d+ files? ready/).first().waitFor({ timeout: 180000 }).catch(() => {});
    a.states = await page.locator('[data-doc-file-state]').evaluateAll((l) => l.map((x) => `${x.dataset.docFile}=${x.dataset.docFileState}`)).catch(() => []);
    console.log('DOCSTATE ' + JSON.stringify({ states: a.states, text: (await page.getByRole('dialog').first().innerText().catch(() => '')).slice(0, 600) }));
    await dl.waitFor({ timeout: 30000 });
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), dl.click()]);
    const p = await download.path();
    mkdirSync(`${a.out}/files`, { recursive: true }); copyFileSync(p, `${a.out}/files/REQ-622_${a.viewport || 'run'}_${Date.now()}.xlsx`);
    a.x = JSON.parse(execFileSync('python3', ['-c', PY, p], { encoding: 'utf8' }));
    console.log('STATE ' + JSON.stringify(a.x));
  },
  async expect(page, a) {
    const c = checks(); const s = a.x?.[a.x?.sheets?.[0]] || {}; const n = (s.headers || []).length;
    c.ok(n >= 15 && n <= 20, `columns ${n}, wanted 15-20`);
    c.ok((s.headerStyles || []).length === n && s.headerStyles.every((h) => h.bold && h.fill), `header style not bold+filled on every header cell: ${JSON.stringify(s.headerStyles)}`);
    c.ok((s.widths || []).length >= 1 && s.widths.every((w) => w > 0), `no column widths: ${s.widths}`);
    c.ok(/state="frozen"/.test(s.pane || '') && /ySplit="1"/.test(s.pane || ''), `header row not frozen: ${s.pane}`);
    const m = /^([A-Z]+)\d+:([A-Z]+)\d+$/.exec(s.autoFilter || '');
    c.ok(!!m && colNum(m[1]) === 1 && colNum(m[2]) === n, `autofilter ${s.autoFilter} does not span all ${n} columns`);
    return c.failures;
  },
};
main(spec, import.meta.url);
