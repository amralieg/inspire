// REQ-796/797/798 on the real Start wizard grid, no injected row. A catalog the walking identity cannot read is picked ONLY if the
// read-only check (POST /api/access-request/check, sends nothing) says no destination would take a request (offered !== true), so clicking
// Request reaches nobody. Then: 796 Try again sits beside the row after Request; 797 the dialog tells the person the exact steps; 798 the page
// link ends activeTab=permissions and the steps say "click Request permission". No candidate = FAIL naming it (never a click that messages an owner).
import { checks, main } from './rowwalk.mjs';
import { permissionStatement } from './permissionStatements.mjs';
export const spec = {
  id: 'REQ-796-798', title: 'No-access catalog: Try again beside Request, exact steps, Permissions tab link', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.obs = { opened: [], candidates: [] };
    await page.evaluate(() => { window.__opened = []; window.open = (...x) => { window.__opened.push(String(x[0])); return null; }; });
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await b.waitFor({ timeout: 20000 }); await b.click(); await page.waitForTimeout(2500); };
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 30000 });
    await page.locator('[data-wiz-kind=choose]').click();
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const tog = page.locator('[data-grid-locked-toggle]');
    if (await tog.count() && (await tog.first().getAttribute('aria-expanded')) !== 'true') { await tog.first().click(); await page.waitForTimeout(800); }
    const locked = page.locator('[data-grid-row][data-grid-state=person]');
    const n = await locked.count();
    const names = await locked.evaluateAll((r) => r.map((x) => x.getAttribute('data-grid-row')));
    a.obs.lockedRows = n;
    for (let i = 0; i < Math.min(n, 40); i++) {
      const name = String(names[i] || '').trim();
      if (!name) continue;
      const got = await page.evaluate(async (statement) => {
        const r = await fetch('/api/access-request/check', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ statements: [statement] }) });
        const t = await r.text(); return { status: r.status, head: t.slice(0, 160) };
      }, permissionStatement('useCatalog', { cat: name, sp: 'someone' })).catch(() => ({ status: 0, head: 'eval failed' }));
      const full = got.head.includes('"offered":true');
      a.obs.candidates.push(`${name}:${got.status}:offered=${full}`);
      if (!full && got.status === 200) { a.obs.pick = name; a.obs.pickIndex = i; break; }
    }
    if (a.obs.pick === undefined) return;
    const row = locked.nth(a.obs.pickIndex);
    await row.getByRole('button', { name: 'Request Access', exact: true }).click();
    await page.waitForTimeout(6000);
    a.obs.afterRow = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    a.obs.tryAgainBeside = await row.getByRole('button', { name: 'Try again', exact: true }).count();
    a.obs.steps = (await page.locator('[data-request-steps]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    const open = page.getByRole('button', { name: 'Open the Permissions page' }).first();
    if (await open.count()) { await open.click(); await page.waitForTimeout(800); }
    a.obs.opened = await page.evaluate(() => window.__opened);
  },
  async expect(page, a) {
    const c = checks(); const o = a.obs || {};
    console.log('REQ-796-798 obs', JSON.stringify(o));
    c.ok(o.lockedRows > 0, `no real unreadable catalog row for the walking identity (candidates=${JSON.stringify(o.candidates)})`);
    c.ok(o.pick !== undefined, `every unreadable catalog would send a real request to its owner, so none was clicked (candidates=${JSON.stringify(o.candidates)})`);
    if (o.pick === undefined) return c.failures;
    c.ok(o.tryAgainBeside === 1, `REQ-796: no Try again beside the row after Request (row text: ${o.afterRow})`);
    c.ok(/Request permission/.test(o.steps || ''), `REQ-797/798: steps do not say click Request permission (steps: ${o.steps})`);
    c.ok(/Click Open the Permissions page/.test(o.steps || '') && /Try again/.test(o.steps || ''), `REQ-797: steps are not exact (steps: ${o.steps})`);
    c.ok((o.opened || []).length === 1 && /[?&]activeTab=permissions$/.test(o.opened[0]), `REQ-798: opened link not ending activeTab=permissions (opened: ${JSON.stringify(o.opened)})`);
    return c.failures;
  },
};
main(spec, import.meta.url);
