// REQ-1121: a signed-in person without access to a table sees it listed with a Request Access control on the wizard Data step (1440 and 1280).
// Usage: --catalog C --schema S --unreadable C.S.T (a table the walk identity cannot read).
import { main } from './rowwalk.mjs';
import { wizardTo, unreadableFacts, unreadableProblems } from './walknw.mjs';
export const spec = {
  id: 'REQ-1121', title: 'Data step: denied table listed with a Request Access control', needs: ['catalog', 'schema', 'unreadable'],
  route: () => '/#/home',
  async steps(page, a) { await wizardTo(page, a, 'data'); a.facts = await unreadableFacts(page, a.unreadable.split(',')[0]); },
  async expect(_p, a) { return unreadableProblems(a.facts || { listed: false }, String(a.unreadable).split(',')[0], { needAsk: true }); },
};
main(spec, import.meta.url);
