// REQ-485 on an installed build: a below-bar use case card reads its reason as plain business text (no snake_case, no "=N" list, no trailing gate name),
// shows one value call to action, and keeps the Calculate box inside the card at 1280 and 1440. Usage: --session <run id>.
// The first card whose quality-bar chip says "no" is used; if the run has none the row is FAIL with "no below-bar card" (a run without one cannot prove it).
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const seen = {};
export const spec = {
  id: 'REQ-485', title: 'Below-bar card: plain reason, one value call to action, Calculate box inside the card', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const list = page.getByRole('region', { name: 'Use case list' });
    const card = list.locator('[data-use-case-row]').filter({ has: page.locator('[data-testid="quality-bar-chip"][data-meets="no"]') }).first();
    seen.cards = await list.locator('[data-use-case-row]').count();
    seen.belowBar = await list.locator('[data-testid="quality-bar-chip"][data-meets="no"]').count();
    if (!seen.belowBar) return;
    await card.scrollIntoViewIfNeeded();
    seen.title = await card.locator('[data-testid="quality-bar-chip"]').getAttribute('title');
    seen.ctas = (await card.locator('[data-value-calculate]').count()) + (await card.locator('[data-value-estimate="set-rule"]').count());
    const outer = await card.boundingBox(); const box = await card.locator('[data-value-calculate]').first().boundingBox().catch(() => null);
    seen.inside = box ? box.x >= outer.x && box.x + box.width <= outer.x + outer.width + 0.5 : null;
    seen.cardText = (await card.innerText()).replace(/\s+/g, ' ');
    await card.locator("[data-row-name]").click();
    const reason = page.locator('[data-testid="quality-bar-reason"]').first();
    await reason.waitFor({ timeout: 15000 }).catch(() => {});
    seen.reason = (await reason.innerText().catch(() => '')).trim();
  },
  async expect() {
    const c = checks();
    if (!c.ok(seen.belowBar > 0, `no below-bar card among ${seen.cards} use cards; the run cannot prove REQ-485`)) return c.failures;
    const bad = (t) => /_|=\s*\d|\bchecks?\s*$|relevance/i.test(t || '');
    c.ok(!bad(seen.title), `chip title not plain: ${seen.title}`);
    c.ok(seen.reason && !bad(seen.reason), `reader reason missing or not plain: "${seen.reason}"`);
    c.ok(seen.ctas === 1, `value calls to action on the card: ${seen.ctas}, expected 1`);
    c.ok(seen.inside !== false, 'Calculate box clipped outside the card');
    return c.failures;
  },
};
main(spec, import.meta.url);
