// REQ-293: the Data groups step of a peer comparison names its entity key in one plain line and never offers that key as a Grouping choice.
// Usage: --session <finished Discover run id> --uc <Peer Benchmarking use case id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-293', title: 'Peer comparison: Data groups step names the entity key and never offers it as a group', needs: ['session', 'uc'],
  route: (a) => `/#/build/${a.session}/${a.uc}`,
  async steps(page) {
    // The Build page only lists the use case; the Data groups step lives in the wizard that "Start Use Case MVP with Genie" (or Build custom) opens.
    const open = page.locator('[data-build-custom], button:has-text("Start Use Case MVP with Genie")').first();
    await open.waitFor({ state: 'visible', timeout: 90000 });
    await open.click();
    await page.locator('[data-step-go]').first().waitFor({ timeout: 60000 });
    // Standard (the default build) has no Data groups step (ADVANCED_ONLY_STEPS); the How step's Advanced choice keeps every step.
    await page.locator('[data-build-choice="advanced"]').first().click();
    await page.waitForTimeout(1000);
    const fs = page.locator('[data-scope-part=grouping]');
    for (let i = 0; i < 14 && !(await fs.count()); i++) {
      const go = page.locator('[data-step-go=grouping]');
      if (await go.count()) { await go.first().click().catch(() => {}); await page.waitForTimeout(1500); continue; }
      const next = page.getByRole('button', { name: /^Next/ });
      if (!(await next.count()) || !(await next.first().isEnabled().catch(() => false))) { await page.waitForTimeout(2000); continue; }
      await next.first().click(); await page.waitForTimeout(1500);
    }
  },
  async expect(page) {
    const c = checks();
    const served = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet][href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((u) => /assets\/index-/.test(u)));
    console.log(`[served assets] ${served.join(',')}`);
    if (!(await c.visible(page.locator('[data-scope-part=grouping]'), 'Data groups step [data-scope-part=grouping] not shown', 60000))) return c.failures;
    const line = (await page.locator('[data-scope-part=grouping] [data-grouping-peer-entity]').first().textContent({ timeout: 15000 }).catch(() => '')) || '';
    console.log(`peer line: ${line}`);
    const m = line.match(/^(.+) is what each record compares, so it cannot also be the group\.$/);
    c.ok(!!m, `no peer entity line on the Data groups step (got "${line}")`);
    const offered = await page.locator('[data-scope-part=grouping] [data-grouping-choice], [data-scope-part=grouping] [data-grouping-combine-column]')
      .evaluateAll((l) => l.map((e) => (e.getAttribute('data-grouping-choice') || e.getAttribute('data-grouping-combine-column') || '').toLowerCase()));
    console.log(`offered: ${offered.join(',') || '(none)'}`);
    if (m) for (const key of m[1].split(/\s*(?:,|\+| and )\s*/)) c.ok(!offered.some((o) => o === key.toLowerCase() || o.split('+').includes(key.toLowerCase())), `entity key "${key}" is offered as a Grouping choice`);
    return c.failures;
  },
};
main(spec, import.meta.url);
