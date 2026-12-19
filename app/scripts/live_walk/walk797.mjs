// REQ-797: after Request the dialog tells the person exactly what to do (steps naming the page and the click).
import { main } from './rowwalk.mjs';
import { openLockedRow, common, checks } from './walkaccessrow.mjs';
export const spec = { id: 'REQ-797', title: 'No-access request tells the person the exact steps', needs: [], route: () => '/#/home',
  steps: (page, a) => { a.useDialog = true; return openLockedRow(page, a); },
  async expect(page, a) { const c = checks(); const o = a.obs || {}; common(o, c);
    c.ok(/Click Open the Permissions page/.test(o.steps || ''), `steps do not name the click: ${o.steps}`);
    c.ok(/Try again/.test(o.steps || ''), `steps do not end with Try again: ${o.steps}`);
    return c.failures; } };
main(spec, import.meta.url);
