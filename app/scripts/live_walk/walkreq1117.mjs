// REQ-1117: Build MVP wizard on an App whose service principal holds READ METADATA shows no Permission Required dialog and accepts the source.
// Usage: --session <finished Discover run id> [--uc <use case title>].
import { main } from './rowwalk.mjs';
import { openMvpWizard, walkMvpPages } from './walknw.mjs';
import { plural } from '../../frontend/src/lib/plural.js';
export const spec = {
  id: 'REQ-1117', title: 'Build MVP wizard: no Permission Required dialog when READ METADATA is granted, source accepted', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) { a.facts = await walkMvpPages(page, await openMvpWizard(page, a)); },
  async expect(_p, a) {
    const f = a.facts || { pages: [], permission: 0, verdict: [], text: '' }; const out = [];
    if (!f.pages.length) out.push('the Build MVP wizard showed no page');
    if (f.permission) out.push(`Permission Required dialog shown on ${plural(f.permission, "wizard page")}`);
    if (f.verdict.some((v) => v === 'error' || v === 'unknown')) out.push(`access verdict ${f.verdict.join(',')}`);
    if (/The App cannot read its sources yet/.test(f.text)) out.push('wizard says the App cannot read its sources');
    return out;
  },
};
main(spec, import.meta.url);
