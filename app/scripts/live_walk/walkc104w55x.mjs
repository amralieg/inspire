// c104w55: REQ-623 the one-click Excel links every use-case ID to its App page. Opens a finished run on the installed App, clicks Download Excel, reads the workbook and checks hyperlinks to the App.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { checks, main } from './rowwalk.mjs';
let wb = null;
export const spec = {
  id: 'REQ-623', title: 'Excel export links every use-case ID to the App',
  route: () => '/#/start',
  async steps(page) {
    await page.waitForTimeout(4000);
    await page.getByRole('button', { name: /^Open$/ }).first().click({ timeout: 20000 });
    await page.waitForTimeout(4000);
    await page.getByRole('tab', { name: /Use cases/ }).first().click({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2000);
    await page.getByRole('button', { name: /More filters/ }).first().click({ timeout: 10000 }).catch(() => {});
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), page.getByRole('button', { name: /Download Excel/ }).first().click({ timeout: 20000 })]);
    const dir = mkdtempSync(join(tmpdir(), 'x623-'));
    const f = join(dir, 'wb.xlsx');
    await dl.saveAs(f);
    const py = 'import zipfile,sys,re\nz=zipfile.ZipFile(sys.argv[1])\nt=""\nfor n in z.namelist():\n  if n.endswith(".xml") or n.endswith(".rels"): t+=z.read(n).decode("utf8","ignore")\nh=re.findall(r"https://[^\\"<> ]*(?:#|/)[^\\"<> ]*",t)\nprint(len(z.namelist()),len(re.findall(r"HYPERLINK|<hyperlink |Type=\\"[^\\"]*hyperlink\\"",t)),len(h),h[:3])';
    wb = { name: dl.suggestedFilename(), out: execFileSync('python3', ['-c', py, f]).toString().trim(), url: page.url() };
    console.log('xlsx probe', JSON.stringify(wb));
  },
  async expect() {
    const c = checks();
    c.ok(!!wb, 'no workbook downloaded');
    if (wb) { const m = wb.out.match(/^(\d+) (\d+) (\d+)/); c.ok(m && +m[2] > 0, `workbook has no hyperlinks: ${wb.out}`); c.ok(m && +m[3] > 0, `workbook has no App URL links: ${wb.out}`); }
    return c.failures;
  },
};
main(spec, import.meta.url);
