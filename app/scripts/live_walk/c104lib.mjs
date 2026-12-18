// c104w36r1 shared helpers for the REQ-461..465 walks on the demo Review page of an installed App.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
export const assetsOf = (page) => page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((s) => /assets\//.test(s)));
export const DEMO = '/#/demo/kinds-retail/review';
export async function openDialog(page) {
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
  const bulk = page.getByRole('checkbox', { name: 'Select all', exact: true }).first();
  if (await bulk.waitFor({ state: 'visible', timeout: 15000 }).then(() => true, () => false)) {
    if ((await bulk.isChecked().catch(() => false)) === false) await bulk.click();
    await page.getByRole('button', { name: /^(Re-generate|Generate) docs for \d+/ }).first().click();
  } else {
    await page.getByRole('button', { name: /^(Re-generate|Generate) docs$/ }).first().click();
  }
  const dialog = page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor({ timeout: 20000 });
  return dialog;
}
export async function toColumns(dialog) {
  for (let i = 0; i < 6; i += 1) {
    if ((await dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page')) === 'columns') return;
    await dialog.getByRole('button', { name: /^Next/ }).click();
  }
}
// Reads an xlsx with python's zipfile (no node zip library on the walk job): returns { headers, linkCount, links }.
export function readXlsx(buf) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'x-')); const f = path.join(dir, 'a.xlsx'); writeFileSync(f, buf);
  const py = `
import zipfile,re,sys,json
z=zipfile.ZipFile(sys.argv[1]); names=z.namelist()
ss=re.findall(r'<si>(.*?)</si>',z.read('xl/sharedStrings.xml').decode(),re.S) if 'xl/sharedStrings.xml' in names else []
ss=[re.sub(r'<[^>]+>','',s) for s in ss]
wb=z.read('xl/workbook.xml').decode(); sheets=re.findall(r'<sheet [^>]*name="([^"]+)"',wb)
out={'sheets':sheets}
for i,n in enumerate(sheets,1):
    x=z.read('xl/worksheets/sheet%d.xml'%i).decode()
    row1=re.search(r'<row[^>]*r="1"[^>]*>(.*?)</row>',x,re.S)
    hs=[]
    if row1:
        for m in re.finditer(r'<c ([^>]*)>(.*?)</c>',row1.group(1),re.S):
            v=re.search(r'<v>(.*?)</v>',m.group(2)); t=re.search(r't="(\\w+)"',m.group(1))
            if v: hs.append(ss[int(v.group(1))] if t and t.group(1)=='s' else v.group(1))
    rels=''
    try: rels=z.read('xl/worksheets/_rels/sheet%d.xml.rels'%i).decode()
    except KeyError: pass
    out[n]={'headers':hs,'hyperlinks':len(re.findall(r'<hyperlink ',x)),'targets':re.findall(r'Target="([^"]+)"',rels)[:3],'formulas':re.findall(r'HYPERLINK\\([^<]{0,160}',x)[:3]}
print(json.dumps(out))
`;
  return JSON.parse(execFileSync('python3', ['-c', py, f], { encoding: 'utf8' }));
}
