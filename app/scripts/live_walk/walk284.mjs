// REQ-284 (WALK-ONLY): a Discover run with a Data Filters label ends with every document written, or names the plain reason.
// Usage: --session <run id> of a finished Discover run that carried a Data Filters label.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-284', title: 'A labelled Discover run never ends "Not written: Strategy Alignment"', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) {
    await page.waitForFunction(() => /Run finished|Completed|did not finish|Not written/i.test(document.body.innerText), null, { timeout: 120000 }).catch(() => {});
    await page.waitForTimeout(2000);
  },
  async expect(page) {
    const c = checks();
    const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    c.ok(!/Not written:[^.]*(Strategy Alignment|Best of Best)/i.test(text), `an analysis step reads as a document that was not written: ${(text.match(/Not written:[^.]*/i) || [''])[0]}`);
    c.ok(/Run finished|Completed/i.test(text), 'the run page shows no finished state');
    for (const m of text.matchAll(/(Strategy Alignment|Best of Best) did not finish(:[^.]*)?/gi)) c.ok(!!m[2] && m[2].length > 3, `"${m[0]}" names no plain reason`);
    return c.failures;
  },
};
main(spec, import.meta.url);
