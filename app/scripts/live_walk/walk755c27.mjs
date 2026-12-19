// REQ-755-c27: one live run shows the discover agent and the App UI together. While the run is live the Monitor shows provisional cards
// (rank order) read from the run's <inspire_db>.__inspire_candidates, skipped steps as neutral, and pending artifacts as "pending, produced at Implement".
// Usage: --session <live run's session id> [--run <run id>]. Read only. Compare the card ids it records with SQL on __inspire_candidates for the same session.
import { checks, main } from './rowwalk.mjs';
const WAIT_MS = Number(process.env.WALK755_WAIT_MS) || 1200000;
export const spec = {
  id: 'REQ-755-c27', title: 'Live discover run: provisional cards, skipped steps and pending artifacts from the same run', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}${a.run ? '/' + a.run : ''}`,
  async steps(page, a) {
    const c = checks(); a.c = c;
    a.seen = { cards: [], skipped: 0, pending: 0 };
    const cards = page.locator('[data-candidate-card][data-provisional="true"]');
    const t0 = Date.now();
    while (Date.now() - t0 < WAIT_MS && (await cards.count()) === 0) await page.waitForTimeout(10000);
    a.seen.cards = await cards.evaluateAll((els) => els.map((e) => [e.getAttribute('data-candidate-card'), e.getAttribute('data-provisional-rank')]));
    c.ok(a.seen.cards.length > 0, `no provisional card on the live Monitor after ${Math.round((Date.now() - t0) / 1000)}s`);
    await page.screenshot({ path: `${a.out}/shots/REQ-755-c27_cards_${a.viewport || 'vp'}.png` }).catch(() => {});
    const ranks = a.seen.cards.map((x) => Number(x[1])).filter(Number.isFinite);
    c.ok(ranks.every((r, i) => i === 0 || ranks[i - 1] <= r), `provisional cards not in provisional_rank order: ${ranks.join(',')}`);
    a.seen.skipped = await page.locator('[data-step-row]').filter({ hasText: /Skipped/ }).count();
    a.seen.pending = await page.locator('[data-pending-artifact]').count();
    a.seen.runText = (await page.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 400);
    console.log('SEEN755 ' + JSON.stringify(a.seen));
  },
  async expect(page, a) { return a.c ? a.c.failures : ['steps did not run']; },
};
main(spec, import.meta.url);
