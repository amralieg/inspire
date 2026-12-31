// REQ-611 (spec A, with REQ-780): the run box is called "Discovery effort saved" (never "consultant cost save"), and no "Expected ROI" box is shown (superseded by REQ-780, Amr 4 Dec).
// Usage: --session <finished run id>. Reads the box [data-consultant-saved] on the Review page.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-611', title: 'Run box reads Discovery effort saved; no consultant cost save wording; no Expected ROI box', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 90000 }); },
  async expect(page) {
    const c = checks();
    const box = page.locator('[data-consultant-saved]');
    await c.visible(box, 'the Discovery effort saved box [data-consultant-saved] is not shown', 30000);
    const t = (await box.first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    c.ok(/Discovery effort saved/i.test(t), `box text lacks "Discovery effort saved": ${t.slice(0, 120)}`);
    console.log(`REQ-611 box text: ${t.slice(0, 200)}`);
    const body = await page.locator('body').innerText();
    c.ok(!/consultant cost sav/i.test(body), 'page still says "consultant cost save(d)"');
    c.ok(!/Expected ROI/i.test(body), 'page shows an Expected ROI box (superseded, REQ-780)');
    return c.failures;
  },
};
main(spec, import.meta.url);
