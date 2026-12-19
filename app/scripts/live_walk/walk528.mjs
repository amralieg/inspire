// REQ-528: the Build wizard App step has no storage choice (Lakebase or Delta is decided by Inspire); it shows the SQL warehouse row only.
// Usage: [--session <finished run id>] [--uc <use case id>]. Without a run the Build page is empty and the row is FAIL (the wizard cannot be opened).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-528', title: 'Build wizard App step: storage is not a choice', needs: [],
  route: (a) => (a.session ? `/#/implement/${a.uc || ''}?session=${a.session}` : '/#/implement'),
  async steps(page) {
    await page.getByRole('button', { name: /App SQL warehouse|Open the App step|Where it lives/i }).first().click({ timeout: 5000 }).catch(() => {});
  },
  async expect(page) {
    const c = checks();
    const text = await page.locator('body').innerText().catch(() => '');
    console.log(`REQ-528 body: ${text.replace(/\s+/g, ' ').slice(0, 400)}`);
    if (!(await c.visible(page.getByText(/SQL warehouse for the App/i), 'the App step ("SQL warehouse for the App") is not shown: the Build wizard cannot be opened here', 8000))) return c.failures;
    const choices = await page.getByRole('radio', { name: /lakebase|delta/i }).count();
    c.ok(choices === 0, `a Lakebase/Delta choice is offered (${choices} radios)`);
    c.ok(!(await page.getByText(/choose where the App reads|App storage:? *(Lakebase|Delta) *\(change\)/i).count()), 'storage guide or choice text is shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
