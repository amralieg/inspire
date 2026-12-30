import { writeFileSync } from 'node:fs';
import { checks, main } from '../rowwalk.mjs';
import { UC_SELECT } from '../walkpick.mjs';
const BAD = /(Traceback|Something went wrong|Internal Server Error|Application error|undefined|NaN|\[object Object\])/;
export const spec = {
  id: 'REQ-594j', title: 'Review, value dialog and story captured for the senior-consultant persona rubric', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    this.review = await page.locator('body').innerText();
    await page.screenshot({ path: `${a.out}/shots/REQ-594j_review_${page.viewportSize().width}.png` }).catch(() => {});
    const btn = page.getByRole('button', { name: /^(Edit value|Calculate value)/ }).first();
    if (await btn.count()) { await btn.click(); await page.waitForTimeout(4000); this.value = await page.locator('[role=dialog]').first().innerText().catch(() => ''); await page.screenshot({ path: `${a.out}/shots/REQ-594j_value_${page.viewportSize().width}.png` }).catch(() => {}); }
    writeFileSync(`${a.out}/REQ-594j_text_${page.viewportSize().width}.txt`, `REVIEW\n${this.review}\n\nVALUE DIALOG\n${this.value || ''}\n`);
  },
  async expect() {
    const c = checks();
    c.ok((this.review || '').length > 200, 'Review shows (nearly) no text');
    c.ok(!BAD.exec(this.review || ''), 'visual defect text on Review');
    c.ok(/\$|€|£|AED|SAR|USD|\d\s?[KMB]\b/.test(this.review || ''), 'Review shows no money figure');
    c.ok((this.value || '').length > 100, 'value dialog did not open with text');
    return c.failures;
  },
};
main(spec, import.meta.url);
