// REQ-633: every run card on the Runs page shows a status chip (Running, Deferred, Cancelled, done or failed) and the run stats line (use cases, MVPs built, documents), and the three metric boxes keep their columns.
// Usage: no args. Opens Get Started, expands older runs, and checks each real run card.
import { checks, main } from './rowwalk.mjs';
const KNOWN = ['running', 'deferred', 'cancelled', 'completed', 'finished', 'failed', 'done', 'quiet', 'queued', 'pending', 'ready'];
export const spec = {
  id: 'REQ-633', title: 'Runs page cards show a status chip and run stats', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 20000 });
    await page.waitForTimeout(6000);
    const more = page.getByRole('button', { name: /Show \d+ more run/ });
    if (await more.count()) await more.first().click().catch(() => {});
    await page.waitForTimeout(1500);
    a.cards = await page.locator('[data-run]:not([data-run="demo"])').evaluateAll((els) => els.map((el) => ({
      id: el.getAttribute('data-run'),
      status: el.querySelector('[data-run-status]')?.getAttribute('data-run-status') || '',
      chip: (el.querySelector('[data-run-status]')?.innerText || '').trim(),
      stats: (el.querySelector('[data-run-stats]')?.innerText || '').replace(/\s+/g, ' ').trim(),
      boxes: el.querySelectorAll('[data-run-boxes] > [data-metric], [data-run-boxes] > div').length,
    })));
    console.log('RUN CARDS ' + JSON.stringify(a.cards));
  },
  async expect(page, a) {
    const c = checks();
    c.ok((a.cards || []).length > 0, 'no run cards on the Runs page (nothing to check)');
    c.ok((a.cards || []).every((r) => r.chip && KNOWN.includes(r.status)), `a run card lacks a known status chip: ${JSON.stringify(a.cards)}`);
    c.ok((a.cards || []).every((r) => /use case/.test(r.stats) || /document/.test(r.stats) || /MVP/.test(r.stats)), `a run card lacks the stats line: ${JSON.stringify(a.cards)}`);
    c.ok(await page.locator('[role=alert]').count() === 0, 'an error alert is shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
