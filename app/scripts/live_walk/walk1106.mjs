// REQ-1106: Genie walk on the built MVP App. One question asked in the App's own box returns one answer table whose headers carry no internal prompt text.
// Usage: --question <text the fixture can answer>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1106', title: 'Built MVP App: a Genie question returns an answer table', needs: ['question'],
  route: () => '/',
  async steps(page, a) {
    const box = page.getByPlaceholder('Ask about the data in this use case').first();
    await box.fill(a.question); await box.press('Enter');
    await page.locator('table').first().waitFor({ state: 'visible', timeout: 180000 });
  },
  async expect(page) {
    const c = checks();
    c.ok(await page.getByPlaceholder('Ask about the data in this use case').count() > 0, 'the ask box is missing');
    const tables = await page.locator('table').evaluateAll((l) => l.map((t) => ({ heads: [...t.querySelectorAll('th')].map((h) => h.innerText.trim()), rows: t.querySelectorAll('tbody tr').length })));
    c.ok(tables.length === 1, `expected one answer table, found ${tables.length}`);
    c.ok(tables.length > 0 && tables[0].rows > 0, 'the answer table has no rows');
    c.ok(tables.length > 0 && tables[0].heads.length > 0 && !tables[0].heads.some((h) => /^(prompt|system|internal)\b/i.test(h)), 'answer headers are missing or show internal prompt text');
    return c.failures;
  },
};
main(spec, import.meta.url);
