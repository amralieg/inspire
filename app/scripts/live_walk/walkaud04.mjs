// REQ-AUD-04: on the Data step the run check runs at load and names the tables the App cannot read in ONE note (Request Access, Leave them out) before Start, so the person never hits an "oops" mid-flow.
// Usage: --catalog <c> --schema <s> --unreadable <catalog.schema.table> [--business <name>]. The schema row is ticked (a schema pick holds the unreadable table).
import { checks, main } from './rowwalk.mjs';
import { expandIfCollapsed } from './tablesGuard.mjs';
export const spec = {
  id: 'REQ-AUD-04', title: 'Data step: unreadable tables named in one access note at load, Leave them out clears it', needs: ['catalog', 'schema', 'unreadable'],
  route: () => '/#/home',
  async steps(page, a) {
    const vis = (l, ms = 60000) => l.first().waitFor({ state: 'visible', timeout: ms });
    await vis(page.getByRole('button', { name: 'Get Started' })); await page.getByRole('button', { name: 'Get Started' }).first().click();
    await vis(page.getByRole('button', { name: 'Start New Discovery' })); await page.getByRole('button', { name: 'Start New Discovery' }).first().click();
    await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
    const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await b.waitFor({ state: 'visible', timeout: 60000 }); await page.waitForFunction((el) => !el.disabled, await b.elementHandle(), { timeout: 60000 }); await b.click(); };
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await vis(page.locator('[data-wiz-step=data]'));
    await page.locator('[data-wiz-kind=choose]').click();
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await expandIfCollapsed(page, a.catalog); await page.waitForTimeout(2000);
    const schemaRow = page.locator(`tr[data-grid-row="${a.catalog}.${a.schema}"]`);
    await vis(schemaRow);
    spec.before = await page.locator('[data-data-access-note]').count(); // nothing picked yet: no note
    await schemaRow.first().locator('input[type=checkbox]').check();
    await page.locator('[data-data-access-note]').first().waitFor({ state: 'visible', timeout: 120000 }).catch(() => {});
    spec.noteText = await page.locator('[data-data-access-note]').first().innerText().catch(() => '');
    spec.hasRequest = await page.locator('[data-data-access-note]').first().getByRole('button', { name: /Request Access/i }).count();
    spec.nextDisabledWithNote = await page.getByRole('button', { name: 'Next', exact: true }).isDisabled().catch(() => null);
    await page.getByRole('button', { name: 'Leave them out' }).first().click();
    await page.waitForTimeout(2500);
    spec.afterLeave = await page.locator('[data-data-access-note]').count();
  },
  async expect(page, a) {
    const c = checks();
    c.ok(spec.before === 0, `the note shows before anything is picked (${spec.before})`);
    c.ok(spec.noteText.includes(a.unreadable), `the access note does not name ${a.unreadable}: ${String(spec.noteText).replace(/\s+/g, ' ').slice(0, 200)}`);
    c.ok(!spec.noteText.includes(a.unreadable.replace(/payroll$/, 'orders')), 'the note names a readable table');
    c.ok(spec.hasRequest > 0, 'the note has no Request Access button');
    c.ok(spec.nextDisabledWithNote === true, `Next is not held while the note shows (disabled=${spec.nextDisabledWithNote})`);
    c.ok(spec.afterLeave === 0, `Leave them out does not clear the note (${spec.afterLeave} left)`);
    console.log('AUD04', JSON.stringify({ note: String(spec.noteText).replace(/\s+/g, ' ').slice(0, 300), request: spec.hasRequest, nextDisabled: spec.nextDisabledWithNote, afterLeave: spec.afterLeave }));
    return c.failures;
  },
};
main(spec, import.meta.url);
