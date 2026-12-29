// REQ-284 (WALK-ONLY): a Discover run with a Data Filters label ends with every document written, or names the plain reason.
// Usage: --session <run id> of a finished Discover run that carried a Data Filters label.
import { checks, main } from './rowwalk.mjs';
export function judge284(text) {
  const out = [];
  if (!/Data Filters/i.test(text)) out.push('the run page shows no Data Filters label, so the run does not carry one');
  if (!/Run finished|Completed/i.test(text)) out.push('the run page shows no finished state');
  for (const m of text.matchAll(/Not written:\s*([^.]*)/gi)) if (!/because|—|–| - |\(/i.test(m[1])) out.push(`a document was not written with no plain reason: Not written: ${m[1].trim()}`);
  for (const m of text.matchAll(/([A-Z][\w ]{2,40}) did not finish(:[^.]*)?/g)) if (!m[2] || m[2].length <= 3) out.push(`"${m[0]}" names no plain reason`);
  return out;
}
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
    for (const f of judge284(text)) c.ok(false, f);
    return c.failures;
  },
};
main(spec, import.meta.url);
