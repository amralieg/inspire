import { checks, main } from '../rowwalk.mjs';
import { UC_SELECT } from '../walkpick.mjs';
const BAD = /(Traceback|Something went wrong|Internal Server Error|Application error|undefined|NaN|\[object Object\])/;
export const spec = {
  id: 'REQ-1241', title: 'Demo replay Review opens within the 60 s bar', needs: [],
  route: (a) => `/#/demo/${a.demo || 'kinds-retail'}/review`,
  async steps(page, a) {
    const t0 = Date.now();
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ state: 'visible', timeout: 90000 });
    this.ms = Date.now() - t0; this.bar = Number(a.bar) || 60000;
    console.log(`REQ-1241 Review first use case row after ${this.ms} ms (bar ${this.bar})`);
  },
  async expect(page) {
    const c = checks();
    c.ok(this.ms !== undefined, 'Review never showed a use case row');
    c.ok(this.ms <= this.bar, `demo replay Review took ${this.ms} ms, bar ${this.bar} ms`);
    const m = BAD.exec(await page.locator('body').innerText()); c.ok(!m, `visual defect text "${m && m[0]}"`);
    return c.failures;
  },
};
main(spec, import.meta.url);
