// REQ-594c/d/e live walk, read only (never presses Accept and save).
// c: Kinds step offers Brand perception and External factor, each ticked kind gets its own page.
// d: Marketplace source shows listings with Request Access, or the plain "No Marketplace listing" line.
// e: Terms step: the accept tick sits below the terms text, and ticking it enables "Accept and save".
// Usage: --session <session id> [--uc <use case title>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const current = (d) => d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().then((t) => t.replace(/^[✓\d\s]+/, '').trim()).catch(() => '');
export const spec = {
  id: 'REQ-594', title: 'Value dialog: brand perception and external factor kinds, Marketplace listings, terms tick below the text', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const r = (a.r = { kinds: {}, pages: [], market: null, terms: null });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const recalc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await recalc.count()) await recalc.click();
    await d.locator('ol[aria-label="Steps"]').first().waitFor({ timeout: 60000 });
    const wait = () => d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
    const advance = async () => {
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) return false;
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) return false;
      const before = await d.innerText(); await next.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500); return true;
    };
    for (let i = 0; i < 20; i++) {
      await wait();
      const name = await current(d);
      const pageId = await d.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => '');
      const title = await d.locator('[data-kind-title]').first().innerText().catch(() => '');
      r.pages.push({ name, pageId, title });
      if (name === 'Kinds') {
        // The plan names each kind for the use case (valueCasePlan.js: label = model name || default), so find the two kinds by position in the driver list (valueDrivers.json order: ..., brand_perception, external_factor), not by a fixed label.
        const boxes = d.getByRole('checkbox', { name: /^Include / });
        const n = await boxes.count(); r.kindCount = n; r.labels = [];
        for (let i = 0; i < n; i++) {
          r.labels.push((await boxes.nth(i).getAttribute('aria-label')).replace(/^Include /, ''));
          if (!(await boxes.nth(i).isChecked())) await boxes.nth(i).check().catch(async () => { await boxes.nth(i).evaluate((e) => e.click()); });
        }
        r.kinds['Brand perception'] = n >= 7; r.kinds['External factor'] = n >= 7; r.brand = r.labels[n - 2]; r.external = r.labels[n - 1];
        if (a.out) await page.screenshot({ path: `${a.out}/shots/REQ-594c_kinds_${page.viewportSize().width}.png` }).catch(() => {});
      }
      if (name === 'Market and public data' && !r.market) {
        const use = d.getByRole('button', { name: /^Use public data$/ });
        if (await use.count()) await use.click();
        await page.waitForTimeout(1500);
        const mp = d.locator('[data-macro-source="marketplace"]');
        if (await mp.count()) await mp.click();
        await page.waitForTimeout(2500);
        r.market = {
          source: await mp.count(),
          listings: await d.locator('[data-marketplace-listing]').count(),
          requestAccess: await d.getByRole('link', { name: /^Request Access$/ }).count(),
          none: await d.locator('[data-marketplace-none]').count(),
          noneText: await d.locator('[data-marketplace-none]').first().innerText().catch(() => ''),
        };
        if (a.out) await page.screenshot({ path: `${a.out}/shots/REQ-594d_market_${page.viewportSize().width}.png` }).catch(() => {});
      }
      if (name === 'Terms and accept') {
        const save = d.getByRole('button', { name: /^Accept and save$/ });
        const tick = d.locator('[data-value-accept]');
        const text = d.locator('[data-value-disclaimer]');
        const tb = await text.first().boundingBox().catch(() => null); const cbb = await tick.first().boundingBox().catch(() => null);
        const before = await save.first().isDisabled().catch(() => null);
        await tick.first().check().catch(async () => { await tick.first().evaluate((e) => e.click()); });
        await page.waitForTimeout(800);
        const after = await save.first().isDisabled().catch(() => null);
        r.terms = { below: !!(tb && cbb && cbb.y >= tb.y + tb.height - 2), disabledBefore: before, disabledAfter: after };
        if (a.out) await page.screenshot({ path: `${a.out}/shots/REQ-594e_terms_${page.viewportSize().width}.png` }).catch(() => {});
        break;
      }
      if (!(await advance())) break;
    }
  },
  async expect(page, a) {
    const c = checks(); const r = a.r || { kinds: {}, pages: [] };
    c.ok(r.kinds['Brand perception'], 'Kinds step lists fewer than 7 kinds (no Brand perception)');
    c.ok(r.kinds['External factor'], 'Kinds step lists fewer than 7 kinds (no External factor)');
    c.ok(r.pages.some((p) => p.title && p.title === r.brand), `no own page titled ${r.brand} (Brand perception); labels ${(r.labels || []).join(' / ')}; titles ${r.pages.map((p) => p.title).join(' > ')}`);
    c.ok(r.pages.some((p) => p.title && p.title === r.external), `no own page titled ${r.external} (External factor)`);
    c.ok(r.market, 'Market and public data step never reached');
    if (r.market) {
      c.ok(r.market.source > 0, 'Marketplace source button missing');
      c.ok(r.market.listings > 0 ? r.market.requestAccess + r.market.listings > 0 : r.market.none > 0, 'neither Marketplace listings nor the plain none line shown');
    }
    c.ok(r.terms, 'Terms step never reached');
    if (r.terms) {
      c.ok(r.terms.below, 'accept tick is not below the terms text');
      c.ok(r.terms.disabledBefore === true, 'Accept and save not disabled before ticking');
      c.ok(r.terms.disabledAfter === false, 'ticking accept did not enable Accept and save');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
