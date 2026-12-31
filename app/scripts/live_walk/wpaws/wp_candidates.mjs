import { checks, main } from '../rowwalk.mjs';
const BAD = /(Traceback|Something went wrong|Internal Server Error|Application error|undefined|NaN|\[object Object\])/;
export const spec = {
  id: 'REQ-755-c27', title: 'One run shows skipped steps, provisional cards and pending artifacts in the App', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(8000); this.monitor = await page.locator('body').innerText(); },
  async expect(page, a) {
    const c = checks(); const mon = this.monitor || '';
    c.ok(/skipped/i.test(mon), 'Monitor shows no step with status "skipped"');
    c.ok(/provisional|eligible candidate/i.test(mon), 'Monitor shows no provisional card from __inspire_candidates');
    c.ok(/pending, produced at Implement|pending/i.test(mon), 'Monitor shows no pending artifact line');
    await page.goto(page.url().replace(/#\/monitor\/.*/, `#/review/${a.session}`), { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(8000);
    const rev = await page.locator('body').innerText();
    c.ok(/pending, produced at Implement/i.test(rev) || /pending/i.test(rev), 'Review/Results shows no pending artifact line');
    c.ok(!BAD.exec(mon + rev), 'visual defect text on Monitor or Review');
    return c.failures;
  },
};
main(spec, import.meta.url);
