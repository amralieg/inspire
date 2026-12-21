// REQ-512e: the Review list rows have no Domain and no MVP-status column; Build MVP and Strategy Docs take their place (Strategy Docs under Build MVP).
// Opens the App's own recorded demo run (Open the demo), so no Discover run is needed. Usage: no extra args.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-512e', title: 'Review list: no Domain or MVP-status column; Build MVP and Strategy Docs columns', needs: [],
  route: () => '/',
  async steps(page) {
    const start = page.getByRole('button', { name: 'Get Started' }).first();
    if (await start.isVisible().catch(() => false)) await start.click({ timeout: 30000 });
    await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 60000 });
    await page.locator('[data-use-case-row]').first().waitFor({ timeout: 90000 });
    this.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href*="assets"]')].map((e) => e.getAttribute('src') || e.getAttribute('href')));
  },
  async expect(page) {
    const c = checks();
    const list = page.getByRole('region', { name: 'Use case list' });
    const rows = list.locator('[data-use-case-row]');
    const n = await rows.count();
    c.ok(n > 0, 'no use case rows');
    const heads = (await list.locator('[data-sort-head]').allInnerTexts()).map((t) => t.replace(/[▲▼]/g, '').trim());
    for (const h of ['#', 'Use case', 'MVP', 'Docs', 'Score', 'Value']) c.ok(heads.some((t) => t.toLowerCase().startsWith(h.toLowerCase())), `header ${h} missing in ${JSON.stringify(heads)}`);
    c.ok(!heads.some((t) => /^domain/i.test(t)), `Domain column header present: ${JSON.stringify(heads)}`);
    c.ok(!heads.some((t) => /status/i.test(t)), `MVP status column header present: ${JSON.stringify(heads)}`);
    const first = rows.first();
    const build = first.getByRole('button', { name: /^(Build MVP|Open MVP|.*MVP.*)$/ }).first();
    const docs = first.getByRole('button', { name: /^(Update Strategy Docs|Strategy Docs)$/ }).first();
    if (await c.visible(build, 'first row has no Build MVP button') && await c.visible(docs, 'first row has no Strategy Docs button')) {
      const b = await build.boundingBox(); const d = await docs.boundingBox();
      c.ok(b && d && b.y + b.height <= d.y + 1 && Math.abs(b.x - d.x) <= 2, `Strategy Docs not under Build MVP (${JSON.stringify(b)} / ${JSON.stringify(d)})`);
    }
    let withBoth = 0;
    for (let i = 0; i < n; i++) if (await rows.nth(i).getByRole('button', { name: /Strategy Docs/i }).count()) withBoth++;
    c.ok(withBoth === n, `${withBoth} of ${n} rows have a Strategy Docs button`);
    console.log(`REQ-512e rows=${n} heads=${JSON.stringify(heads)} assets=${JSON.stringify(this.assets)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
