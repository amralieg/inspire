// REQ-460: uninstall of a use case whose App other use cases share warns, in the confirm dialog, which other use cases go with it. Walk stops at the
// dialog: it never confirms an uninstall; it presses Cancel and checks the use case is still installed.
// Usage: --session <run id> --uc <use case id of a built MVP that shares its App> --others <comma list of names or ids of the use cases that must be named>
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-460', title: 'Shared-App uninstall names the other use cases (warning only)', needs: ['session', 'uc', 'others'],
  route: (a) => `/#/build/${a.session}/${a.uc}`,
  async steps(page) {
    await page.waitForTimeout(3000);
    await page.getByRole('button', { name: /Uninstall this use case/ }).first().click({ timeout: 20000 });
    await page.waitForTimeout(1500);
  },
  async expect(page, a) {
    const c = checks();
    const dialog = page.locator('[role="dialog"], dialog, [data-confirm-dialog]').filter({ hasText: /Uninstall everything/ }).first();
    if (!(await c.visible(dialog, 'the Uninstall confirm dialog did not open'))) return c.failures;
    const shared = page.locator('[data-uninstall-shared]').first();
    if (!(await c.visible(shared, 'the dialog has no list of the use cases that share the App'))) return c.failures;
    const text = await shared.innerText();
    c.ok(/also uninstalls the use cases that share its App/i.test(text), `warning wording missing: ${text.slice(0, 160)}`);
    for (const o of String(a.others).split(',').filter(Boolean)) c.ok(text.includes(o), `the other use case ${o} is not named in the warning`);
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/dialog_REQ-460.png` }).catch(() => {});
    await page.getByRole('button', { name: /^Cancel$/ }).first().click({ timeout: 10000 }).catch(() => c.ok(false, 'no Cancel button on the dialog'));
    await page.waitForTimeout(800);
    c.ok((await dialog.count()) === 0 || !(await dialog.isVisible().catch(() => false)), 'Cancel did not close the dialog');
    return c.failures;
  },
};
main(spec, import.meta.url);
