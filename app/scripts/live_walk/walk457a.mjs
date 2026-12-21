// REQ-457a: Build wizard first step: How should I build the App? Standard default, highlighted. Needs: --session with an MVP use case. Written from the row's acceptance; syntax-checked only, never run against an installed App.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-457a', title: 'Build wizard first step: How should I build the App? Standard default, highlighted', needs: ['session'],
  route: (a) => `/?session=${a.session}&page=implement`,
  async steps(page, a) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    c.ok((await page.locator('body').innerText()).includes('How should I build the App?'), 'first step question not shown'); const std = page.getByRole('radio', { name: /Standard/ }).first(); if (await std.count()) c.ok(await std.isChecked().catch(() => false), 'Standard is not the default'); else c.ok(false, 'no Standard option');
    return c.failures;
  },
};
main(spec, import.meta.url);
