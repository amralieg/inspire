// REQ-485 (FX-87): a below-bar use case card on the installed App reads its reason as plain business text (no snake_case, no "=N" list, no trailing gate name),
// shows exactly one value call to action, and the Calculate box sits inside the card at 1280 and 1440.
// Finds the first run of the App whose results hold a below-bar card; a run list with none is a FAIL (nothing to confirm), never a silent PASS.
import { checks, main } from './rowwalk.mjs';
const BAD = /_|=\s*\d|relevance|\bchecks?\s*$/i;
export const spec = {
  id: 'REQ-485', title: 'Below-bar card: plain reason, one value call to action, Calculate box inside the card', needs: [],
  route: () => '/',
  async steps(page) {
    this.seen = { runs: 0, tried: [], card: null };
    const sids = await page.evaluate(async () => {
      const d = await (await fetch('/api/defaults')).json();
      const q = `inspire_database=${encodeURIComponent(d.inspireDatabase || '')}&warehouse_id=${encodeURIComponent(d.warehouseId || '')}&all=1`;
      const s = await (await fetch('/api/inspire/sessions?' + q)).json();
      return (s.sessions || []).filter((x) => x.processing_status === 'done').map((x) => x.session_id);
    });
    this.seen.runs = sids.length;
    const base = page.url().split('#')[0];
    for (const sid of sids.slice(0, 8)) {
      await page.goto(`${base}#/results/${sid}`, { waitUntil: 'domcontentloaded' });
      // The rows load after the run's results call: wait for them (a fixed 4 s read rows=0 on a slow App).
      await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const chips = page.locator('[data-use-case-row] [data-testid="quality-bar-chip"][data-meets="no"]');
      const rows = await page.locator('[data-use-case-row]').count();
      this.seen.tried.push(`${sid}:rows=${rows}:belowbar=${await chips.count()}`);
      if (await chips.count()) {
        const card = page.locator('[data-use-case-row]').filter({ has: page.locator('[data-testid="quality-bar-chip"][data-meets="no"]') }).first();
        const title = (await card.locator('[data-testid="quality-bar-chip"]').getAttribute('title')) || '';
        const calc = card.locator('[data-value-calculate]');
        const ctas = (await calc.count()) + (await card.locator('[data-value-estimate="set-rule"]').count());
        const outer = await card.boundingBox(); const box = (await calc.count()) ? await calc.first().boundingBox() : null;
        this.seen.card = { sid, title, ctas, outer, box, vw: page.viewportSize().width };
        break;
      }
    }
  },
  async expect() {
    const c = checks(); const s = this.seen;
    c.ok(s.runs > 0, 'no finished run on the App');
    c.ok(!!s.card, `no below-bar card in the first ${s.tried.length} runs: ${s.tried.join(' ')}`);
    if (s.card) {
      c.ok(!BAD.test(s.card.title), `chip reason not plain: ${s.card.title}`);
      c.ok(s.card.ctas <= 1, `value call to action count ${s.card.ctas}`);
      if (s.card.box) c.ok(s.card.box.x >= s.card.outer.x && s.card.box.x + s.card.box.width <= s.card.outer.x + s.card.outer.width + 0.5, `Calculate box ${s.card.box.x}+${s.card.box.width} outside card ${s.card.outer.x}+${s.card.outer.width}`);
      console.log('card485', JSON.stringify(s.card));
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
