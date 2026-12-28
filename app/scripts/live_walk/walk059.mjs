// REQ-059 (Amr): no internal jargon in customer copy. Walks the generated pages of one finished session (Review, one use case panel, Docs, Monitor)
// and fails on any term of the shared list (agent/tests/fixtures/customer_jargon_terms.json). Usage: --session <run id>.
import { readFileSync } from 'node:fs';
import { checks, main } from './rowwalk.mjs';
const TERMS = JSON.parse(readFileSync(new URL('../../agent/tests/fixtures/customer_jargon_terms.json', import.meta.url), 'utf8')).terms
  .filter((term) => !term.dialog_exempt).map((term) => ({ id: term.id, re: new RegExp(term.pattern, term.flags) }));
export const jargonIn = (text) => TERMS.flatMap((term) => { const hit = String(text).match(term.re); return hit ? [`${term.id}: "${hit[0]}"`] : []; });
const PAGES = ['review', 'monitor', 'docs'];
export const spec = {
  id: 'REQ-059', title: 'Generated pages carry no internal term', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    await page.locator('[data-use-case-row]').first().click();
    await page.waitForTimeout(1500);
  },
  async expect(page, a) {
    const c = checks();
    const seen = [];
    const read = async (label) => { const text = await page.locator('body').innerText(); seen.push([label, text]); };
    await read('review');
    for (const name of PAGES.slice(1)) {
      await page.goto(page.url().split('#')[0] + `#/${name}/${a.session}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await page.waitForTimeout(2500);
      await read(name);
    }
    c.ok(seen.every(([, text]) => text.trim().length > 40), 'a page rendered no text, so it was not checked');
    for (const [label, text] of seen) for (const hit of jargonIn(text)) c.ok(false, `${label} page: ${hit}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
