// REQ-1279: Build MVP wizard on a built App: the lakebase step answers with no 403, and a Permission Required dialog lists only missing grants (GRANT statements).
// Usage: --session <finished Discover run id> [--uc <use case title>].
import { main } from './rowwalk.mjs';
import { openMvpWizard, walkMvpPages, watchApi, clean } from './walknw.mjs';
export const spec = {
  id: 'REQ-1279', title: 'Build MVP wizard: no lakebase 403, Permission Required lists only missing grants', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const lake = watchApi(page, /lakebase/i);
    const seen = await walkMvpPages(page, await openMvpWizard(page, a));
    const stmts = await page.locator('[data-permission-statements]').evaluateAll((l) => l.map((e) => e.textContent)).catch(() => []);
    a.facts = { lake, seen, stmts: stmts.map(clean) };
  },
  async expect(_p, a) {
    const f = a.facts || { lake: [], seen: { pages: [] }, stmts: [] }; const out = [];
    if (!f.seen.pages.length) out.push('the Build MVP wizard showed no page');
    for (const r of f.lake.filter((x) => x.status === 403)) out.push(`lakebase 403: ${r.method} ${r.path}`);
    if (!f.lake.length) out.push('no lakebase request was made (the lakebase step was not reached)');
    if (f.seen.permission && !f.stmts.length) out.push('Permission Required dialog lists no statements');
    for (const s of f.stmts) if (!/GRANT/i.test(s)) out.push(`dialog lists a non-grant line: ${s.slice(0, 80)}`);
    return out;
  },
};
main(spec, import.meta.url);
