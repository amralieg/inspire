// REQ-593a refusal leg (walkpin4): the walk identity can browse a catalog it cannot read; the Start wizard Data step marks it "No access" with Request, never ticks it,
// and the served asset names equal the build. Usage: --unreadable <catalog> --schema <schema> --table <table in it the walk identity cannot read> --assets <comma list of served asset file names of the build>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-593a-R03', title: 'Start wizard Data step: a catalog the signed-in identity cannot read is refused with Request, not ticked', needs: ['unreadable', 'assets', 'schema', 'table'],
  route: () => '/',
  async steps(page, a) {
    const index = await (await page.request.get(new URL('/', page.url() === 'about:blank' ? process.env.WALK_APP : page.url()).href)).text();
    a.served = [...index.matchAll(/assets\/([A-Za-z0-9_.-]+\.(?:js|css))/g)].map((m) => m[1]);
    await page.getByRole('button', { name: /Get Started/ }).first().click(); await page.waitForTimeout(2500);
    const next = async () => { await page.getByRole('button', { name: 'Next', exact: true }).click(); await page.waitForTimeout(2500); };
    if (!(await page.locator('[data-wiz-step=start]').count())) await page.getByRole('button', { name: 'Start New Discovery' }).first().click();
    await page.getByLabel('Business Name', { exact: true }).fill('Walk refusal'); await page.locator('[data-wiz-step=start]').waitFor();
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-step=data]').waitFor();
    await page.locator('[data-wiz-kind=choose]').click();
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 240000 }).catch(() => {});
    const toggle = page.locator('[data-grid-locked-toggle]');
    if (await toggle.count() && (await toggle.first().getAttribute('aria-expanded')) === 'false') await toggle.first().click();
    await page.waitForTimeout(1500);
    const open = async (name) => { const b = page.getByRole('button', { name: `Expand ${name}`, exact: true }); if (await b.count()) { await b.click(); await page.waitForTimeout(4000); await page.getByText(/^Loading$/).waitFor({ state: 'hidden', timeout: 60000 }).catch(() => {}); } };
    await open(a.unreadable); await open(`${a.unreadable}.${a.schema}`);
    const full = `${a.unreadable}.${a.schema}.${a.table}`;
    const row = page.locator(`[data-grid-row="${full}"]`);
    await row.first().scrollIntoViewIfNeeded().catch(() => {});
    a.rowText = (await row.first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    a.rowState = await row.first().getAttribute('data-grid-state').catch(() => null);
    a.tickable = await page.getByRole('checkbox', { name: full, exact: true }).count();
    a.subtree = await page.locator(`[data-grid-row^="${a.unreadable}"]`).evaluateAll((l) => l.map((e) => `${e.getAttribute('data-grid-row')} [${e.getAttribute('data-grid-state')}] ${e.innerText.replace(/\s+/g, ' ')}`));
    a.full = full;
  },
  async expect(page, a) {
    const c = checks();
    const want = a.assets.split(',');
    c.ok(want.every((f) => a.served.includes(f)) && a.served.length === want.length, `served assets ${a.served.join(',')} differ from build ${a.assets}`);
    c.ok(a.rowText && a.rowText.includes(a.table), `table ${a.full} is not listed; rows under the catalog: ${(a.subtree || []).join(' ; ')}`);
    c.ok(/No access|cannot read/.test(a.rowText || ''), `no refusal wording on the row: ${a.rowText}`);
    c.ok(a.tickable === 0, 'the unreadable table can be ticked');
    c.ok(await page.locator(`[data-grid-row="${a.full}"]`).getByRole('button', { name: /Request Access|Let go\/inspire read/ }).count() > 0, 'no Request button on the row');
    console.log(`SUBTREE ${(a.subtree || []).join(' ; ')}`);
    console.log(`ROW ${a.full} state=${a.rowState} text=${a.rowText}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
