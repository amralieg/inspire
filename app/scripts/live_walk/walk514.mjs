// REQ-514: in the Build MVP wizard, "App with Genie" is a fixed card (no checkbox, no notebook, no Genie Agent choice) and Dashboard and Alert are the only toggles.
// Usage: --session <finished or running discovery session with at least one use case>. Opens Review, Build MVP on the first row, steps to "How will people use this use case?", never builds.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-514', title: 'Build wizard: App with Genie is a fixed card, only Dashboard and Alert toggle', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('button', { name: /^(Re)?build MVP/i }).first().click({ timeout: 60000 });
    const dlg = page.locator('[role=dialog]');
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    const heading = dlg.getByRole('heading', { name: 'How will people use this use case?' });
    for (let k = 0; k < 14 && !(await heading.count()); k++) {
      const gone = dlg.getByText(/is not one go\/inspire built that you can open/);
      if (await gone.count()) { await dlg.getByRole('radio', { name: /Create a new App/ }).first().check().catch(() => {}); await page.waitForTimeout(1000); }
      const n = dlg.getByRole('button', { name: /^Next/ }).first();
      for (let w = 0; w < 20 && (await n.isDisabled().catch(() => false)); w++) await page.waitForTimeout(1500);
      await n.click(); await page.waitForTimeout(1500);
    }
  },
  async expect(page) {
    const c = checks();
    const card = page.locator('[data-choice="outputs"] [data-output="app"]');
    if (!(await c.visible(card, 'App with Genie card [data-output="app"] not shown', 30000))) return c.failures;
    c.ok(/App with Genie/.test(await card.first().innerText()), 'card does not read "App with Genie"');
    c.ok((await card.first().locator('input[type=checkbox], [role=checkbox], [role=switch]').count()) === 0, 'App with Genie card has a checkbox or switch (must be fixed)');
    const names = await page.locator('[data-choice="outputs"]').first().getByRole('checkbox').evaluateAll((l) => l.map((e) => (e.getAttribute('aria-label') || e.closest('label')?.innerText || e.parentElement?.innerText || '').trim().split('\n')[0]));
    c.ok(names.length === 2 && /^Dashboard/.test(names[0] || '') && /^Alert/.test(names[1] || ''), `toggles must be only Dashboard and Alert, found: ${JSON.stringify(names)}`);
    c.ok((await page.locator('[data-output="notebook"]').count()) === 0, 'notebook is offered as an output');
    return c.failures;
  },
};
main(spec, import.meta.url);
