// REQ-554: on a built use case the page nudges "Build another: N more use cases in this run are ready to build"; its button opens the next unbuilt use case.
// Usage: --session <discovery session id> --uc <a built use case id>. Route is that use case's Build page.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-554', title: 'Built use case nudges to build another', needs: ['session', 'uc'],
  route: (a) => `/#/build/${a.session}/${a.uc}`,
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const nudge = page.locator('[data-build-another]');
    if (!await c.visible(nudge, 'REQ-554: no Build another nudge on a built use case', 30000)) return c.failures;
    c.ok(/Build another/.test(await nudge.innerText()), 'REQ-554: nudge text lacks "Build another"');
    await nudge.getByRole('button').click();
    await page.waitForTimeout(1500);
    c.ok(!page.url().endsWith(`/${a.uc}`), 'REQ-554: the nudge button did not open another use case');
    await page.screenshot({ path: `${a.out}/shots/REQ-554_${a.viewport || 'vp'}.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
