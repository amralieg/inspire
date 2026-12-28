// REQ-581 (hb08): Monitor shows provisional use case cards and a skipped step as neutral; Review/Results shows "pending, produced at Implement" for artifacts left for Implement.
// Usage: --session <run id> [--cards N] [--route monitor|review]. --cards is the number of eligible/selected candidates not yet arrived as final cards, read from SQL (__inspire_candidates) at the same time.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-581', title: 'Discover redesign: provisional cards, skipped steps neutral, pending artifacts', needs: ['session'],
  route: (a) => `/#/${a.route || 'monitor'}/${a.session}`,
  async steps(page, a) {
    a.served = await page.evaluate(() => [...document.scripts].map((s) => s.src).filter((u) => /\/assets\/index-[^/]*\.js/.test(u)).map((u) => u.split('/assets/')[1]).join(','));
    console.log(`SERVED ${a.served} BUILT ${a.built || '?'}`);
    await page.waitForTimeout(8000);
    a.cardCount = await page.locator('[data-candidate-card][data-provisional="true"]').count();
    a.pendingCount = await page.locator('[data-pending-artifact]').count();
    a.skippedText = await page.locator('body').innerText().then((t) => (t.match(/skipped/gi) || []).length);
    console.log(`REQ-581 DOM cards=${a.cardCount} pending=${a.pendingCount} skippedMentions=${a.skippedText}`);
  },
  async expect(page, a) {
    const c = checks();
    if (a.built) c.ok(String(a.served).includes(a.built), `served asset ${a.served} != built ${a.built}`);
    const body = await page.locator('body').innerText();
    c.ok(body.trim().length > 80, 'page is empty');
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown');
    if (a.cards !== undefined) c.ok(a.cardCount === Number(a.cards), `provisional cards on the page ${a.cardCount} != SQL ${a.cards}`);
    if (a.pending !== undefined) c.ok(a.pendingCount === Number(a.pending), `pending chips on the page ${a.pendingCount} != SQL ${a.pending}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
