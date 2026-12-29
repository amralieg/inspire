// REQ-1279: Build MVP wizard on a built App: the lakebase step answers with no 403, and a Permission Required dialog lists only missing grants (GRANT statements).
// Usage: --session <finished Discover run id> --missing-file <file, one GRANT statement per line, the grants the App SP lacks; empty file = none missing> [--uc <use case title>].
import { main } from './rowwalk.mjs';
import { readFileSync } from 'node:fs';
import { openMvpWizard, walkMvpPages, watchApi, grantListProblems } from './walknw.mjs';
export const spec = {
  id: 'REQ-1279', title: 'Build MVP wizard: no lakebase 403, Permission Required lists only missing grants', needs: ['session', 'missing-file'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const lake = watchApi(page, /lakebase/i);
    const seen = await walkMvpPages(page, await openMvpWizard(page, a));
    a.facts = { lake, seen, missing: readFileSync(a['missing-file'], 'utf8').split('\n').filter((l) => l.trim()) };
  },
  async expect(_p, a) {
    const f = a.facts || { lake: [], seen: { pages: [], stmts: [], permission: 0 }, missing: null }; const out = [];
    if (!f.seen.pages.length) out.push('the Build MVP wizard showed no page');
    for (const r of f.lake.filter((x) => x.status === 403)) out.push(`lakebase 403: ${r.method} ${r.path}`);
    if (!f.lake.length) out.push('no lakebase request was made (the lakebase step was not reached)');
    if (!f.missing) out.push('no missing-grants list was read');
    else out.push(...grantListProblems(f.seen.stmts, f.missing, f.seen.permission));
    return out;
  },
};
main(spec, import.meta.url);
