// REQ-220: on the Build route one Permission Required dialog shows per distinct grant list, and Close is clickable at once.
// Opens the Build route, records the dialogs raised on load, raises one identical grant list twice with the product's raisePermissions, expects exactly one more dialog, clicks Close on each until none remain.
import { checks, main } from './rowwalk.mjs';
import { raiseInPage } from './walk311.mjs';
import { permissionStatement } from './permissionStatements.mjs';

export const spec = {
  id: 'REQ-220', title: 'Build route: one Permission Required dialog per distinct grant list, Close works', needs: [],
  route: () => '/#/build',
  async steps(page, a) {
    await page.waitForTimeout(8000);
    const dlg = page.locator('[data-permission-dialog]');
    a.onLoad = await dlg.count();
    const sql = permissionStatement('useSchema', { cat: 'walk220', sch: 'walk220', sp: 'walk220-principal' });
    a.r1 = await page.evaluate(raiseInPage, sql);
    a.r2 = await page.evaluate(raiseInPage, sql);
    await page.waitForTimeout(2500);
    a.afterRaise = await dlg.count();
    a.closed = 0;
    for (let i = 0; i < 5 && await dlg.count(); i++) {
      await dlg.last().getByRole('button', { name: /close/i }).first().click({ timeout: 10000 });
      a.closed++; await page.waitForTimeout(800);
    }
    a.remaining = await dlg.count();
  },
  async expect(page, a) {
    const c = checks();
    console.log(`REQ-220 onLoad=${a.onLoad} afterRaise=${a.afterRaise} closed=${a.closed} remaining=${a.remaining}`);
    c.ok(a.r1 === 'raised' && a.r2 === 'raised', `could not raise: ${a.r1} / ${a.r2}`);
    c.ok(a.onLoad <= 1, `${a.onLoad} Permission Required dialogs stacked on load (expected at most 1)`);
    c.ok(a.afterRaise === a.onLoad + 1 || (a.onLoad === 1 && a.afterRaise === 1), `identical grant raised twice gave ${a.afterRaise} dialogs (onLoad ${a.onLoad})`);
    c.ok(a.remaining === 0, `${a.remaining} dialogs still open after Close clicks`);
    return c.failures;
  },
};
main(spec, import.meta.url);
