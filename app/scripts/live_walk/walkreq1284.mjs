// REQ-1284: wizard Data step with a table the user cannot read: the table is not labelled Accessible and shows the unreadable state.
// Usage: --catalog C --schema S --unreadable C.S.T.
import { main } from './rowwalk.mjs';
import { wizardTo, unreadableFacts, unreadableProblems } from './walknw.mjs';
export const spec = {
  id: 'REQ-1284', title: 'Data step: unreadable table is never labelled Accessible', needs: ['catalog', 'schema', 'unreadable'],
  route: () => '/#/home',
  async steps(page, a) { await wizardTo(page, a, 'data'); a.facts = await unreadableFacts(page, a.unreadable.split(',')[0]); },
  async expect(_p, a) { return unreadableProblems(a.facts || { listed: false }, String(a.unreadable).split(',')[0]); },
};
main(spec, import.meta.url);
