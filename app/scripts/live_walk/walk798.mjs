// REQ-798: the Permissions page link ends activeTab=permissions and the steps say click Request permission.
import { main } from './rowwalk.mjs';
import { openLockedRow, common, checks } from './walkaccessrow.mjs';
export const spec = { id: 'REQ-798', title: 'Permissions link ends activeTab=permissions, steps say Request permission', needs: [], route: () => '/#/home',
  steps: (page, a) => { a.useDialog = true; return openLockedRow(page, a); },
  async expect(page, a) { const c = checks(); const o = a.obs || {}; common(o, c);
    c.ok(/Request permission/.test(o.steps || ''), `steps do not say Request permission: ${o.steps}`);
    c.ok((o.opened || []).length === 1 && /[?&]activeTab=permissions$/.test(o.opened[0]), `opened link not ending activeTab=permissions: ${JSON.stringify(o.opened)}`);
    return c.failures; } };
main(spec, import.meta.url);
