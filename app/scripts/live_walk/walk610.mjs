// REQ-610 + REQ-611 (Amr rows): the Review header shows "Avg go/inspire score", the run header shows "Discovery effort saved". Read-only: opens #/review/<session>, never starts or changes anything.
// Usage: --session <id>. The shown average is written to the walk log so the caller compares it with SQL.
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'REQ-610-611', title: 'Review header avg score and run header Discovery effort saved', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('checkbox').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {}); },
  async expect(page, a) {
    const c = checks();
    const body = await page.locator('body').innerText();
    const m = body.match(/Avg go\/inspire score\s*\n?\s*([0-9]+(?:\.[0-9]+)?|n\/a|-)/i);
    c.ok(!!m, 'REQ-610: no "Avg go/inspire score" in the Review header');
    c.ok(!!m && /^[0-9]/.test(m[1]), `REQ-610: avg score is not a number (${m && m[1]})`);
    console.log(`REQ-610 avg=${m && m[1]}`);
    const saved = await page.locator('[data-consultant-saved], [aria-label="Discovery effort saved"]').first().innerText().catch(() => '');
    c.ok(/Discovery effort saved/i.test(saved || body), 'REQ-611: no "Discovery effort saved" in the run header');
    console.log(`REQ-611 saved=${(saved || '').replace(/\s+/g, ' ').slice(0, 120)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
