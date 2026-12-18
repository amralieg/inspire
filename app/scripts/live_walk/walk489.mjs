// REQ-489: a value total reads as business value at stake, never as a run's cost; every value disclaimer has a warning icon before it.
// Usage: no args. Start page -> Runs list (Get Started) -> first run's Results page. A run with no value yet shows no label: that is a FAIL (nothing to confirm), never a silent PASS.
import { checks, main } from './rowwalk.mjs';
export const LABEL = 'Business value at stake';
// The label is styled uppercase, so innerText returns it in capitals: match without case.
const has = (text) => text.toLowerCase().includes(LABEL.toLowerCase());
export const spec = {
  id: 'REQ-489', title: 'Value label "Business value at stake" and a warning icon before every disclaimer', needs: [],
  route: () => '/',
  async steps(page) {
    this.seen = { startBody: '', runsBody: '', runs: 0, results: null };
    await page.waitForTimeout(2000);
    this.seen.startBody = await page.locator('body').innerText();
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 20000 }).catch(() => {});
    // The list shows "Loading your runs" first: wait for the cards, then for a card with its value box (a run with no value shows none).
    await page.locator('[data-run]').first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {});
    await page.locator('[data-run] [data-run-value-box]').first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
    this.seen.runsBody = await page.locator('body').innerText();
    this.seen.runs = await page.locator('[data-run]').count();
    this.seen.runBoxes = await page.locator('[data-run] [data-run-value-box]').count();
    this.seen.disc = await this.disclaimers(page);
    const withValue = page.locator('[data-run]:has([data-run-value-box])');
    const sid = this.seen.runs ? await (this.seen.runBoxes ? withValue : page.locator('[data-run]')).first().getAttribute('data-run') : null;
    if (sid) {
      await page.goto(`${page.url().split('#')[0]}#/results/${sid}`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-run-value-box]').first().waitFor({ state: 'visible', timeout: 30000 }).catch(() => {});
      this.seen.results = { sid, header: await page.locator('[data-run-value-box]').count(), body: await page.locator('body').innerText(), disc: await this.disclaimers(page) };
    }
    this.seen.assets = await page.evaluate(async () => {
      const srcs = [...document.querySelectorAll('script[src]')].map((s) => s.src);
      const out = [];
      for (const s of srcs) { const t = await (await fetch(s)).text(); out.push({ src: s.split('/').pop(), hasLabel: t.includes('Business value at stake'), hasOld: t.includes('Value of this run') }); }
      return out;
    });
  },
  // Each disclaimer's previous sibling element or own container must hold the warning icon (role=img aria-label=Warning) before the text.
  async disclaimers(page) {
    return page.locator('[data-value-disclaimer]').evaluateAll((els) => els.map((p) => {
      const icon = p.parentElement.querySelector('[role=img][aria-label="Warning"]');
      return { icon: !!icon, before: !!icon && !!(icon.compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING), visible: p.offsetParent !== null };
    }));
  },
  async expect() {
    const c = checks(); const s = this.seen;
    c.ok(s.assets.some((x) => x.hasLabel) && !s.assets.some((x) => x.hasOld), `served assets: ${JSON.stringify(s.assets)}`);
    c.ok(!/Value of this run/i.test(s.startBody + s.runsBody + (s.results?.body || '')), '"Value of this run" appears in the UI');
    c.ok(s.runs > 0, 'Runs list has no run, so no value label can be shown live');
    if (s.runs) c.ok(s.runBoxes > 0 && has(s.runsBody), `Runs card shows no "${LABEL}" box (run boxes ${s.runBoxes})`);
    if (s.results) { c.ok(s.results.header > 0 && has(s.results.body), `Results header lacks "${LABEL}"`); }
    const all = [...(s.disc || []), ...(s.results?.disc || [])];
    c.ok(all.length > 0, 'no value disclaimer shown');
    c.ok(all.every((d) => d.icon && d.before), `disclaimer without a warning icon before it: ${JSON.stringify(all)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
