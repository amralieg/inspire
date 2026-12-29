// REQ-0870 step 2 (WALK-ONLY): during Discover the Monitor lists provisional cards; none repeats another, none repeats a final use case card.
// Usage: --session <running or finished Discover run id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-0870', title: 'Provisional cards merge into final use case cards without duplicates', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.locator('[data-live-use-case], [data-provisional]').first().waitFor({ timeout: 120000 }); },
  async expect(page) {
    const c = checks();
    const s = await page.evaluate(() => {
      const text = (el) => (el.querySelector('p') || el).innerText.trim().toLowerCase();
      return {
        provisional: [...document.querySelectorAll('[data-provisional]')].map((el) => ({ id: el.getAttribute('data-candidate-card'), name: text(el) })),
        final: [...document.querySelectorAll('[data-live-use-case]')].map((el) => (el.innerText.split('\n').find((l) => l.trim()) || '').trim().toLowerCase()),
      };
    });
    c.ok(new Set(s.provisional.map((p) => p.id)).size === s.provisional.length, 'two provisional cards share one candidate');
    c.ok(new Set(s.provisional.map((p) => p.name)).size === s.provisional.length, 'two provisional cards carry one name');
    const dup = s.provisional.filter((p) => s.final.includes(p.name));
    c.ok(!dup.length, `provisional cards repeat final cards: ${dup.map((p) => p.name).join(', ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
