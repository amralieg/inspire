// REQ-594h: every generated use case has a value calculated with default assumptions, with no click: on a finished Discover run the Review list
// shows no "Calculate value" button left (each use case shows "Edit value"). Usage: --session <run's session id>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const NONE = (page) => page.getByRole('button', { name: /^Calculate value/ });
const DONE = (page) => page.getByRole('button', { name: /^Edit value/ });
export const spec = {
  id: 'REQ-594h', title: 'Every use case has a value from default assumptions, no Calculate click', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    for (let i = 0; i < 40 && (await NONE(page).count()) > 0; i++) await page.waitForTimeout(3000); // the auto run saves the defaults in the background
  },
  async expect(page) {
    const c = checks();
    c.ok(await page.getByRole('checkbox', { name: UC_SELECT }).count() > 0, 'no use case rows on the Review list');
    c.ok(await NONE(page).count() === 0, `${await NONE(page).count()} use ${(await NONE(page).count()) === 1 ? 'case' : 'cases'} still show "Calculate value"`);
    c.ok(await DONE(page).count() > 0, 'no use case shows "Edit value"');
    return c.failures;
  },
};
main(spec, import.meta.url);
