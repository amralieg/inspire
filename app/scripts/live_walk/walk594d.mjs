// REQ-594d: Value macro step lists Marketplace listings that fit a factor; Request Access link is absolute; an empty list says so.
// Live checks on the installed App: (1) the served bundle carries the step text, (2) GET /api/inspire/value/marketplace answers with absolute links
// for request_access listings and { listings: [] } for a nonsense factor, (3) with --session, the Value dialog opens and the Market step shows the listings or the "No Marketplace listing fits" line.
// Usage: [--session <id>] [--uc <use case title>] [--factor <label>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const ask = async (page, factor) => {
  const lib = await import('./walklib.mjs');
  const r = await page.request.get(`${lib.APP}/api/inspire/value/marketplace?factor=${encodeURIComponent(factor)}&label=${encodeURIComponent(factor)}`);
  return { status: r.status(), body: await r.json().catch(() => null) };
};
export const spec = {
  id: 'REQ-594d', title: 'Value macro step: Marketplace listings, absolute Request Access link, empty list says so',
  route: (a) => (a.session ? `/#/review/${a.session}` : '/'),
  async steps(page, a) {
    a.api = {};
    for (const [k, f] of [['fit', a.factor || 'consumer spending'], ['none', 'zzqxv qqjwk']]) a.api[k] = await ask(page, f);
    const html = await (await page.request.get((await import('./walklib.mjs')).APP + '/')).text();
    const js = [...html.matchAll(/(?:src|href)="([^"]*assets\/[^"]+\.js)"/g)].map((m) => m[1]);
    a.bundleHit = false; a.assets = js;
    // The step text lives in a lazy chunk (ImplementWizard-*.js): follow the chunk names the entry bundle names, one level deep.
    const base = (await import('./walklib.mjs')).APP + '/';
    const seen = new Set();
    for (const u of js) {
      const entry = await (await page.request.get(new URL(u, base).href)).text();
      const chunks = [u, ...[...entry.matchAll(/["'`](?:\.?\/?assets\/|\.\/)?([A-Za-z0-9_.-]+\.js)["'`]/g)].map((m) => '/assets/' + m[1])];
      for (const c of chunks) {
        if (seen.has(c)) continue; seen.add(c);
        const r = await page.request.get(new URL(c, base).href); if (!r.ok()) continue;
        if ((await r.text()).includes('No Marketplace listing fits this value factor')) { a.bundleHit = true; a.hash = c; }
      }
    }
    a.assets = [...seen];
    if (!a.session) return;
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    for (let i = 0; i < 6 && !(await d.locator('[data-wizard-page^="macro:"]').count()); i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const next = d.getByRole('button', { name: /^Next$/ }); await next.waitFor({ state: 'visible', timeout: 20000 });
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      await next.click(); await page.waitForTimeout(2500);
    }
    const use = d.getByRole('button', { name: /Use public data/ }); if (await use.count()) { await use.click(); await page.waitForTimeout(4000); }
    a.ui = { text: (await d.innerText()).replace(/\n+/g, ' / ').slice(0, 600), links: await d.locator('[data-marketplace-listing] a').evaluateAll((as) => as.map((x) => x.getAttribute('href'))), none: await d.locator('[data-marketplace-none]').count(), listings: await d.locator('[data-marketplace-listing]').count() };
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.bundleHit, `served bundle lacks the empty-list line; assets=${(a.assets || []).join(',')}`);
    c.ok(a.api?.fit?.status === 200 && Array.isArray(a.api.fit.body?.listings), `fit factor route status=${a.api?.fit?.status}`);
    c.ok(a.api?.none?.status === 200 && Array.isArray(a.api.none.body?.listings) && a.api.none.body.listings.length === 0, `nonsense factor must give an empty list; got ${JSON.stringify(a.api?.none?.body).slice(0, 200)}`);
    for (const l of a.api?.fit?.body?.listings || []) if (l.state === 'request_access' || l.url) c.ok(/^https:\/\//.test(l.url || ''), `Request Access link not absolute: ${l.url}`);
    a.summary = { hash: a.hash, fit: (a.api?.fit?.body?.listings || []).map((l) => ({ state: l.state, url: l.url })), none: a.api?.none?.body, ui: a.ui };
    console.log('SUMMARY ' + JSON.stringify(a.summary));
    if (a.session) {
      c.ok(a.ui && (a.ui.listings > 0 || a.ui.none > 0), 'macro step shows neither listings nor the empty-list line');
      for (const h of a.ui?.links || []) c.ok(/^https:\/\//.test(h || ''), `UI Request Access href not absolute: ${h}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
