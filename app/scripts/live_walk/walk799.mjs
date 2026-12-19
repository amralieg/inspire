// REQ-799: Try again sits at the row of the listed catalog beside Request and only re-checks (sends no second request).
import { main } from './rowwalk.mjs';
import { openLockedRow, common, checks } from './walkaccessrow.mjs';
export const spec = { id: 'REQ-799', title: 'Try again at the row level in the catalog grid', needs: [], route: () => '/#/home',
  steps: (page, a) => openLockedRow(page, a),
  async expect(page, a) { const c = checks(); const o = a.obs || {}; common(o, c);
    c.ok(o.tryAgain === 1, `no Try again at the row after Request (row: ${o.afterRow})`);
    c.ok(o.checkCalls === 1, `Try again did not re-check the read once (calls ${o.checkCalls})`);
    c.ok(o.sendCalls === 1, `Try again sent a second request (sends ${o.sendCalls})`);
    c.ok(/Still no access/.test(o.afterTry || ''), `row does not say Still no access after Try again: ${o.afterTry}`);
    return c.failures; } };
main(spec, import.meta.url);
