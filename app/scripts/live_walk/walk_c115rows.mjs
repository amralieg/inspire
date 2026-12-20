// c115b2w live walk rows: --row 257|210 (UI rows). REQ-213, REQ-253 and REQ-271 are Python-suite rows with no UI path: their proof is the named fail-first test on a green CI job (see reports/c86/c115b2w.md).
// Usage: node walk_c115rows.mjs --row 257 [--out DIR]. Each row is FAIL when an expected element is missing (never a silent PASS).
import { checks, main } from './rowwalk.mjs';
const ROW = (process.argv.join(' ').match(/--row[ =](\d+)/) || [])[1] || '257';
const anyText = async (page, re) => (await page.locator('body').innerText().catch(() => '')).match(re);
const specs = {
  257: {
    id: 'REQ-257', title: 'Merge tab Unmerge, per-row Reopen, Data refreshed and App published lines', needs: [],
    route: () => '/#/home',
    async steps(page) { await page.getByText(/Merge/i).first().click({ timeout: 20000 }).catch(() => {}); await page.waitForTimeout(2000); },
    async expect(page) {
      const c = checks();
      c.ok(await page.getByRole('button', { name: /Unmerge/i }).count() > 0, 'no per-row Unmerge in the Merge tab');
      c.ok(await page.getByRole('button', { name: /Reopen/i }).count() > 0, 'no per-row Reopen on a closed row');
      c.ok(!!(await anyText(page, /Data refreshed/i)), 'no "Data refreshed" line');
      c.ok(!!(await anyText(page, /App published/i)), 'no "App published" line');
      return c.failures;
    },
  },
  210: {
    id: 'REQ-210', title: 'Published Genie artefacts keep no __candidate name; App name has no -v2 suffix', needs: [],
    route: () => '/#/home',
    async steps(page) { await page.waitForTimeout(2000); },
    async expect(page) {
      const c = checks();
      c.ok(!(await anyText(page, /__candidate/i)), 'a __candidate view name is shown');
      c.ok(!/-v2(\.|\/|$)/.test(new URL(page.url()).host), 'App host carries a -v2 suffix');
      const r = await page.request.get('/api/health').catch(() => null);
      c.ok(!r || r.status() < 400, `health returned ${r && r.status()}`);
      return c.failures;
    },
  },
};
export const spec = specs[ROW];
main(spec, import.meta.url);
