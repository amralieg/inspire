// REQ-1164: SELECT revoked before the run: the Data step lists the table as unreadable (state person|app) with Request Access, per viewport.
// Usage: --catalog C --schema S --unreadable C.S.T (the table whose SELECT was revoked before launching).
import { main } from './rowwalk.mjs';
import { wizardTo, unreadableFacts, unreadableProblems } from './walknw.mjs';
export const spec = {
  id: 'REQ-1164', title: 'Revoked table is listed unreadable with Request Access on the Data step', needs: ['catalog', 'schema', 'unreadable'],
  route: () => '/#/home',
  async steps(page, a) { await wizardTo(page, a, 'data'); a.facts = await unreadableFacts(page, a.unreadable.split(',')[0]); },
  async expect(_p, a) { return unreadableProblems(a.facts || { listed: false }, String(a.unreadable).split(',')[0], { needAsk: true, needState: true }); },
};
main(spec, import.meta.url);
