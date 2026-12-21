// REQ-478: no service principal, SP, GRANT, MANAGE or raw app-xxxx identity text reaches a business user on Start, Runs, Review or the Build step.
// Usage: --session <run id> [--uc <use case id>]. Scans the visible text of each screen; an empty page is a FAIL.
import { checks, main } from './rowwalk.mjs';
export const BAD = /(service principal|\bSP\b|\bGRANT\b|\bMANAGE\b|\bapp-[a-z0-9]{6,}\b)/i;
export const spec = {
  id: 'REQ-478', title: 'No permission or identity text on screens a business user sees', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    this.seen = [];
    const grab = async (name) => { await page.waitForTimeout(2500); this.seen.push({ name, text: await page.locator('body').innerText() }); };
    await grab('review');
    const base = page.url().split('#')[0];
    if (a.uc) { await page.goto(`${base}#/build/${a.session}/${a.uc}`, { waitUntil: 'domcontentloaded' }); await grab('build'); }
    await page.goto(`${base}#/`, { waitUntil: 'domcontentloaded' }); await grab('start');
  },
  async expect() {
    const c = checks();
    for (const s of this.seen) { c.ok(s.text.trim().length > 40, `${s.name}: empty page`); const m = BAD.exec(s.text); c.ok(!m, `${s.name}: shows "${m && m[0]}"`); }
    return c.failures;
  },
};
main(spec, import.meta.url);
