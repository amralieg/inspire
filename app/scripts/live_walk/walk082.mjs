import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-082', title: 'Access card: one primary action fits the rights; grant, copy and check-again states', needs: ['session', 'primary'],
  route: (a) => `/?session=${a.session}&page=implement`,
  async steps(page, a) {
    await page.locator('[data-app-reads-primary]').first().waitFor({ state: 'visible', timeout: 60000 });
    await page.locator('[data-app-reads-choice="check"]').click();
    await page.waitForTimeout(3000);
    if (await page.locator('[data-app-reads-primary]').count()) await page.locator('[data-app-reads-primary]').first().click();
    await page.waitForTimeout(3000);
    if (a.primary === 'copy') await page.locator('[data-app-reads-choice="copy"]').first().click().catch(() => {});
  },
  async expect(page, a) {
    const c = checks();
    const primary = page.locator('[data-app-reads-primary]');
    c.ok(await primary.count() === 1, `${await primary.count()} primary actions on the access card, want exactly 1`);
    c.ok(await primary.first().getAttribute('data-app-reads-primary') === a.primary, `primary action is not ${a.primary}`);
    c.ok(await page.locator('[data-app-reads-choice="check"]').count() === 1, 'no quiet Check again action');
    c.ok(await page.locator('[data-app-reads-primary="grant"]').count() + await page.locator('[data-app-reads-choice="grant"]').count() <= 1, 'Grant access is offered twice');
    const body = await page.locator('body').innerText();
    const answered = a.primary === 'grant' ? /granted|The App can read/i.test(body) && !/could not|failed/i.test(await page.locator('[data-app-reads-result]').allInnerTexts().then((t) => t.join(' '))) : /grant SQL is copied|Permission Required|could not be copied/i.test(body);
    c.ok(answered, `no ${a.primary} outcome is shown after the click`);
    return c.failures;
  },
};
main(spec, import.meta.url);
