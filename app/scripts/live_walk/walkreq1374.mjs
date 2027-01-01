// REQ-1374: after two Discover runs, the Review Documents panel downloads Excel, PDF and PPTX with no export 404; each file is non-empty (1440 and 1280).
// Usage: --session <run 1 id, saved documents, a second run of the same business done>.
import { main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
import { openDocumentsPanel } from './walkdocsexport404.mjs';
import { watchApi, exportProblems } from './walknw.mjs';
import { statSync } from 'node:fs';
export const KINDS = [/\.xlsx$/i, /\.pdf$/i, /\.pptx$/i];
export const spec = {
  id: 'REQ-1374', title: 'Documents: Excel, PDF and PPTX download with no export 404', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const responses = watchApi(page, /docs|export|download/i);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByRole('tab', { name: /^Overview/ }).first().click();
    await openDocumentsPanel(page);
    await page.waitForFunction(() => ['.xlsx', '.pdf', '.pptx'].every((x) => [...document.querySelectorAll('[data-doc-file]')].some((e) => e.dataset.docFile.toLowerCase().endsWith(x))), null, { timeout: 60000 }).catch(() => {});
    const names = await page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
    const files = [];
    for (const k of KINDS) {
      const name = names.find((n) => k.test(n)); if (!name) { files.push({ name: String(k), bytes: 0, missing: true }); continue; }
      const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.getByRole('button', { name: `Download ${name}`, exact: true }).first().click()]);
      const p = `/tmp/req1374_${Date.now()}_${name.replace(/[^\w.]/g, '_')}`; await d.saveAs(p); files.push({ name, bytes: statSync(p).size });
    }
    a.facts = { responses, files };
  },
  async expect(_p, a) {
    const f = a.facts || { responses: [], files: [] };
    return [...exportProblems(f.responses, f.files.filter((x) => !x.missing)), ...f.files.filter((x) => x.missing).map((x) => `the Documents panel lists no file matching ${x.name}`)];
  },
};
main(spec, import.meta.url);
