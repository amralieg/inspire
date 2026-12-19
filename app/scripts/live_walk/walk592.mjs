// REQ-592: the Monitor page of a finished discovery run shows "Prompt cache: N% cached · $X saved" ([data-prompt-cache]); the caller compares N with round(sum(cache_read)/sum(input_total)*100) from the step ledger by SQL.
// Usage: --session <run id>.
import { writeFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-592', title: 'Monitor page: Prompt cache line (hit % and $ saved) matches the step ledger', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(5000); },
  async expect(page, a) {
    const c = checks();
    const loc = page.locator('[data-prompt-cache]');
    const seen = await c.visible(loc, 'no [data-prompt-cache] line on the Monitor page');
    const text = seen ? (await loc.first().innerText()).replace(/\s+/g, ' ').trim() : '';
    c.ok(/^Prompt cache: \d+% cached/.test(text), `Prompt cache line is not "N% cached": "${text}"`);
    writeFileSync(`${a.out}/req592_line.txt`, text);
    return c.failures;
  },
};
main(spec, import.meta.url);
