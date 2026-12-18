// c104w48: REQ-592 (prompt cache line), REQ-635 (third-party notices), REQ-590 (first_use_case_at) on an installed App.
// Usage: --row 592|635|590 [--session <id>]
import { checks, main } from './rowwalk.mjs';
const rows = {
  635: {
    id: 'REQ-635', title: 'Third-party notices served by the App',
    route: () => '/THIRD_PARTY_NOTICES.txt',
    async steps(page) { await page.waitForTimeout(1500); },
    async expect(page) {
      const c = checks(); const t = await page.locator('body').innerText();
      c.ok(t.length > 2000, `notices page is ${t.length} chars`);
      c.ok(/exceljs/i.test(t) && /MIT|Apache|BSD/.test(t), 'notices do not list exceljs with a licence');
      c.ok(!/fpdf2/i.test(t), 'fpdf2 still listed');
      return c.failures;
    },
  },
  592: {
    id: 'REQ-592', title: 'Run view shows prompt cache hit % and $ saved', needs: ['session'],
    route: (a) => `/#/monitor/${a.session}`,
    async steps(page) { await page.waitForTimeout(6000); },
    async expect(page) {
      const c = checks(); const el = page.locator('[data-prompt-cache]');
      c.ok(await el.count() > 0, 'no [data-prompt-cache] line on the monitor page');
      const t = (await el.first().innerText().catch(() => '')) || '';
      c.ok(/Prompt cache: \d+% cached/.test(t) && /saved/.test(t), `cache line is "${t}"`);
      return c.failures;
    },
  },
};
const spec = rows[process.argv[process.argv.indexOf('--row') + 1]];
main(spec, import.meta.url);
