// REQ-583: before a Let Inspire Decides run, the wizard separates dev from prod: Find-data scope lists catalogs, advises production data, and warns on each dev-looking catalog without dropping it.
// Usage: no extra args. Needs a workspace with at least one dev-looking catalog name (dev, test, demo, sandbox...) visible to the App.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-583', title: 'Wizard Find-data scope: dev/prod labels, dev warning keeps the pick', needs: [],
  route: () => '/#/home',
  async steps(page) {
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(2500);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.waitForTimeout(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Walk 583');
    const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await b.waitFor({ timeout: 20000 }); await b.click(); await page.waitForTimeout(2500); };
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-kind=find]').click({ timeout: 20000 });
    await page.getByText(/^Counting your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await page.getByText('Choose catalogs', { exact: true }).first().click({ timeout: 20000 });
    await page.waitForTimeout(2500);
    // Choose catalogs starts with none ticked: tick one dev-looking catalog (the pick must stay, with a warning) and one production-looking one.
    for (const n of ['cr_demo_finance_output', 'amr_ali_cat']) await page.locator(`[data-wiz-scope-catalog="${n}"] input`).check({ timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(1000);
  },
  async expect(page) {
    const c = checks();
    await c.visible(page.locator('[data-production-advice]'), 'REQ-583: no production-data advice on the Find-data scope');
    await c.visible(page.locator('[data-wiz-scope-counts]'), 'REQ-583: no catalog counts shown');
    const names = await page.locator('[data-wiz-scope-catalog]').evaluateAll((els) => els.map((e) => e.getAttribute('data-wiz-scope-catalog')));
    c.ok(names.length > 0, 'REQ-583: no catalog listed');
    const devNames = names.filter((n) => n.split(/[^a-zA-Z0-9]+/).some((p) => /^(dev|test|qa|uat|sandbox|staging|stg|scratch|tmp|demo|sample|samples|poc)\d*$/i.test(p)));
    const warns = await page.locator('[data-wiz-dev-warning]').allInnerTexts();
    console.log(`catalogs=${names.length} devLooking=${devNames.length} warnings=${warns.length}`);
    c.ok(warns.some((w) => w.startsWith('cr_demo_finance_output ')), 'REQ-583: the ticked dev-looking catalog has no warning') && c.ok(!warns.some((w) => w.startsWith('amr_ali_cat ')), 'REQ-583: a production-looking catalog is warned as dev'); c.ok(devNames.length === 0 || warns.length > 0, 'REQ-583: dev-looking catalogs are listed but no dev warning is shown');
    c.ok(warns.every((w) => /looks like a dev (catalog|schema); go\/inspire advises production data\./.test(w)), `REQ-583: warning text differs: ${warns[0]}`);
    c.ok(await page.locator('[data-wiz-scope-catalog="cr_demo_finance_output"] input:checked').count() === 1, 'REQ-583: the dev-looking picks were dropped (none stay ticked)');
    return c.failures;
  },
};
main(spec, import.meta.url);
