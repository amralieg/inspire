// REQ-593a R03 re-walk (walk593r): on the Data step (Let me choose), a table the signed-in person cannot read stays listed, is not Accessible, cannot be ticked, and says who to ask for SELECT.
// Usage: --catalog C --schema S --readable C.S.T (both read) --unreadable C.S.T2 (App reads, person not) --appCatalog X --appLocked X.S.T3 (person reads, App not).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'R03_593a_state', title: 'Data step: a table the App cannot read is amber, never Accessible; readable tables are Accessible', needs: ['catalog', 'schema', 'appLocked', 'appCatalog', 'unreadable', 'readable'],
  route: () => '/#/home',
  async steps(page, a) {
    const settle = (ms) => page.waitForTimeout(ms);
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Refusal walk');
    const next = async () => { const b = page.getByRole('button', { name: /^Next/ }).first(); for (let k = 0; k < 60 && (await b.isDisabled()); k++) await settle(1000); await b.click(); await settle(2500); };
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 60000 });
    await page.locator('[data-wiz-kind=choose]').click(); await settle(3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    const log = (m) => console.log('STEP', m);
    const rows = async () => (await page.locator('[data-grid-row]').evaluateAll((es) => es.map((e) => e.getAttribute('data-grid-row')))).filter((n) => /c97_walk593r/.test(n));
    // Expand by exact aria-label (Expand <fullName>), then wait for the next level's rows; log the rows and screenshot on timeout.
    const expand = async (name, child) => {
      const btn = page.getByRole('button', { name: `Expand ${name}`, exact: true });
      await btn.waitFor({ timeout: 120000 }); await btn.scrollIntoViewIfNeeded(); await btn.click();
      try { await page.locator(`[data-grid-row="${child}"]`).waitFor({ timeout: 60000 }); log(`expanded ${name}, saw ${child}`); }
      catch { log(`TIMEOUT after expanding ${name}; rows: ${(await rows()).join(',')}`); await page.screenshot({ path: `${a.out}/shots/R03_593a_expand_timeout.png` }).catch(() => {}); throw new Error(`no row ${child} after expanding ${name}`); }
    };
    await expand(a.catalog, `${a.catalog}.${a.schema}`);
    await expand(`${a.catalog}.${a.schema}`, a.readable);
    log(`rows ${(await rows()).join(',')}`);
    await expand(a.appCatalog, `${a.appCatalog}.${a.schema}`);
    await expand(`${a.appCatalog}.${a.schema}`, a.appLocked);
    log(`rows ${(await rows()).join(',')}`);
  },
  async expect(page, a) {
    const c = checks();
    const rowOf = (t) => page.locator(`[data-grid-row="${t}"]`);
    const txt = async (t) => { const r = rowOf(t); return (await r.count()) === 1 ? (await r.innerText()).replace(/\s+/g, ' ') : null; };
    const ok = await txt(a.readable), amber = await txt(a.appLocked), red = await txt(a.unreadable);
    console.log('ROW readable', ok); console.log('ROW appLocked', amber); console.log('ROW unreadable', red);
    c.ok(ok !== null && /Accessible/.test(ok) && await rowOf(a.readable).getByRole('checkbox').count() === 1, `readable table is not Accessible and tickable: ${ok}`);
    c.ok(amber !== null, `app-locked table ${a.appLocked} is not listed`);
    if (amber !== null) { c.ok(!/Accessible/.test(amber), `app-locked row reads Accessible: ${amber}`); c.ok(/cannot read/.test(amber), `app-locked row lacks the cannot-read state: ${amber}`); c.ok(await rowOf(a.appLocked).getByRole('checkbox').count() === 0, 'app-locked row can be ticked'); }
    c.ok(red !== null && !/Accessible/.test(red) && /No access/.test(red), `person-unreadable row wrong: ${red}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
