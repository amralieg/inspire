// REQ-790: the Start New Discovery wizard step 1 owns the run currency (a currency picker, a combobox), so the value surfaces can show it as a label only.
// The value wizard and Edit value form (label only, no picker) need a finished run: pass --session and --uc to also walk them (spec790v); without them only step 1 is walked.
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'REQ-790', title: 'Start wizard step 1 has the currency picker', needs: [], route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.locator('[data-wiz-step="start"]').waitFor({ state: 'visible', timeout: 30000 });
    const dlg = page.locator('[role=dialog]').first();
    a.picker = await dlg.locator('#run-currency[role=combobox]').count();
    a.label = await dlg.getByText('Currency for all value figures').count();
    a.value = await dlg.locator('#run-currency').inputValue().catch(() => '');
    await dlg.locator('#run-currency').click();
    a.options = await page.getByRole('option').count();
    await page.screenshot({ path: `${a.out}/shots/REQ-790_picker_${page.viewportSize().width}.png` }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.picker === 1, `currency picker (combobox #run-currency) count ${a.picker}`);
    c.ok(a.label === 1, `label "Currency for all value figures" count ${a.label}`);
    c.ok(a.value && a.value.length > 0, 'picker shows no currency');
    c.ok(a.options > 1, `picker lists ${a.options} currencies`);
    return c.failures;
  },
};
main(spec, import.meta.url);
