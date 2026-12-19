// Read-only probe: lists the title and value verbs of every use case row on the review page (for choosing --uc of a row walk).
import { main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'PROBE-titles', title: 'List use case titles on the review page', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const names = await page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((es) => es.map((e) => e.getAttribute('aria-label')));
    console.log(`TITLES ${JSON.stringify(names)}`);
  },
  async expect() { return []; },
};
main(spec, import.meta.url);
