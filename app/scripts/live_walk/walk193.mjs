// REQ-193: a segmentation use case built with the wizard defaults is not refused for grouping ("requires one fitted model per inspire_group").
// Usage: --session <discover/build session id of a segmentation use case built with the default Grouping>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-193', title: 'Segmentation with the default Grouping builds, no one-model-per-group refusal', needs: ['session'],
  route: (a) => `/#/build/${a.session}`,
  async steps(page) { await page.waitForTimeout(6000); },
  async expect(page) {
    const c = checks();
    const body = await page.locator('body').innerText();
    c.ok(body.trim().length > 50, 'the Build page is empty');
    c.ok(!/requires one fitted model per inspire_group/i.test(body), 'the Build page shows the one-fitted-model-per-group refusal');
    c.ok(!/choose Global grouping until multi-group/i.test(body), 'the Build page asks the user to choose Global grouping');
    return c.failures;
  },
};
main(spec, import.meta.url);
