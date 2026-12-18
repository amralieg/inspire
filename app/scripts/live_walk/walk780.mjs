// REQ-780 (Amr): "I never asked for an ROI box, remove this". Row check on the installed build: the review page's use case rows, the Results header and the value wizard show no ROI box or ROI row.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-780', title: 'No ROI box on rows, header or wizard', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.waitForSelector('[data-value-box]', { timeout: 120000 });
    await page.waitForTimeout(2000);
    const roi = () => page.evaluate(() => ({ text: (document.body.innerText.match(/\bROI\b|return on investment/gi) || []).length, nodes: document.querySelectorAll('[data-roi], [data-roi-box], [aria-label*="ROI"]').length }));
    a.review = await roi();
    a.rows = await page.locator('[data-use-case-row]').count();
    const opener = page.locator('[data-value-edit]:visible, [data-value-calculate]:visible').first();
    await opener.waitFor({ timeout: 240000 });
    const editing = (await opener.getAttribute('data-value-edit')) !== null;
    await opener.click();
    if (editing) await page.getByRole('button', { name: 'Recalculate' }).click();
    const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
    await dialog.waitFor({ timeout: 30000 });
    a.wizard = { text: 0, nodes: 0 };
    for (let i = 0; i < 9; i += 1) {
      const r = await roi(); a.wizard.text += r.text; a.wizard.nodes += r.nodes;
      const nxt = dialog.getByRole('button', { name: 'Next', exact: true });
      if (!(await nxt.count()) || !(await nxt.isEnabled())) break;
      await nxt.click(); await page.waitForTimeout(600);
    }
    console.log(`ROI review ${JSON.stringify(a.review)} rows ${a.rows} wizard ${JSON.stringify(a.wizard)}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.rows > 0, 'no use case rows on the page');
    c.ok(a.review.text === 0 && a.review.nodes === 0, `ROI on the review page: ${JSON.stringify(a.review)}`);
    c.ok(a.wizard.text === 0 && a.wizard.nodes === 0, `ROI in the wizard: ${JSON.stringify(a.wizard)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
