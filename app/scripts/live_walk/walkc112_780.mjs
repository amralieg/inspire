// REQ-780: no ROI box on the Review page or in the Value dialog (Amr: "I never asked for an ROI box, remove this"). Usage: --session <finished run id>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-780', title: 'No ROI box on Review or in the Value dialog', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    a.review = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    await page.waitForTimeout(4000);
    a.dialog = (await d.innerText()).replace(/\s+/g, ' ');
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.review.length > 200, 'Review page text missing');
    c.ok(!/\bROI\b|return on investment/i.test(a.review), 'Review page shows an ROI box');
    c.ok(/Value|Discovery effort saved/i.test(a.review), 'Review page shows no value or effort box');
    c.ok(!/\bROI\b|return on investment/i.test(a.dialog), 'Value dialog shows an ROI box');
    console.log('REQ-780 review head', a.review.slice(0, 300));
    return c.failures;
  },
};
main(spec, import.meta.url);
