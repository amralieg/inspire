// REQ-104: on a built App's Build page, "Build next" lists the use cases that share its data; each row has a highlighted "Build Now" (no wizard, builds with the current App's settings) and a "Build custom" that opens the wizard.
// Usage: --session <run id> --focus <a built (live) use case id> [--press-now: also press Build Now on the first row and read that no wizard opens and the row goes busy].
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-104', title: 'Build next: Build Now (highlighted, no wizard) and Build custom (opens the wizard)', needs: ['session', 'focus'],
  route: (a) => `/#/build/${a.session}/${a.focus}`,
  async expect(page, a) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-next-step-row]'), 'no [data-next-step-row]: Build next shows no sibling use case', 60000))) return c.failures;
    const rows = await page.locator('[data-next-step-row]').count();
    const now = await page.locator('[data-next-step-row] [data-build-now]').count();
    const custom = await page.locator('[data-next-step-row] [data-build-custom]').count();
    c.ok(rows > 0 && now === rows && custom === rows, `rows ${rows}, Build Now ${now}, Build custom ${custom}`);
    const cls = await page.locator('[data-build-now]').first().getAttribute('class').catch(() => '');
    const cls2 = await page.locator('[data-build-custom]').first().getAttribute('class').catch(() => '');
    c.ok(/bg-primary-solid/.test(cls || '') && !/bg-primary-solid/.test(cls2 || ''), 'Build Now is not the highlighted (primary) button');
    c.ok((await page.locator('[data-build-now]').first().textContent()).trim() === 'Build Now', 'button text is not "Build Now"');
    const first = page.locator('[data-next-step-row]').first();
    await first.screenshot({ path: `${a.out}/shots/REQ-104_row_${a.vp || 'x'}.png` }).catch(() => {});
    if (a['press-now']) {
      const dlg = () => page.locator('[data-wizard-body], [role=dialog]').count();
      await first.locator('[data-build-now]').click();
      await page.waitForTimeout(4000);
      c.ok((await dlg()) === 0, 'Build Now opened a wizard/dialog');
      const busy = await first.locator('[data-build-now]').getAttribute('aria-busy').catch(() => null);
      const txt = await first.textContent();
      c.ok(busy === 'true' || /Building/.test(txt) || (await first.locator('[data-build-progress]').count()) > 0 || !(await first.locator('[data-build-now]').count()), `Build Now pressed but the row shows no build started: ${txt.slice(0, 160)}`);
    } else {
      await first.locator('[data-build-custom]').click();
      c.ok(await c.visible(page.locator('[data-wizard-body]'), 'Build custom did not open the wizard [data-wizard-body]', 60000), 'x');
    }
    return c.failures.filter((f) => f !== 'x');
  },
};
main(spec, import.meta.url);
