// REQ-600: Start New Discovery offers Standard Discovery by default with AI Enhanced as a plain opt-in; Let Inspire decide and Let me choose lead to the same later steps; advanced instructions are not on the happy path.
// Usage: none (opens the wizard on the installed App).
import { checks, main } from './rowwalk.mjs';
import { sameFlowVerdict, shapeOf } from './walkDomDiff.mjs';
export const spec = {
  id: 'REQ-600', title: 'Discover wizard: same steps on both data paths, advanced is opt-in', needs: [], route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.locator('[data-wiz-step="start"]').waitFor({ state: 'visible', timeout: 30000 });
    await page.getByLabel('Business Name').fill('Walk Co');
    a.start = await page.locator('[role=dialog]').first().innerText();
    await page.getByRole('button', { name: /^Next/ }).click(); await page.locator('[data-wiz-step="path"]').waitFor({ timeout: 20000 });
    a.path = await page.locator('[role=dialog]').first().innerText();
    const stepperShape = () => page.evaluate(`(() => { ${shapeOf.toString()}; return shapeOf(document.querySelector('[data-wizard-stepper]')); })()`);
    const kinds = page.locator('[data-wiz-kind]');
    a.shapes = [];
    for (let i = 0; i < await kinds.count(); i += 1) { await kinds.nth(i).click({ timeout: 20000 }); a.shapes.push(await stepperShape()); }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(/Let Inspire (decide|find)/i.test(a.path) && /Let me choose/i.test(a.path), 'REQ-600: the path step does not offer both Let Inspire decide and Let me choose');
    c.ok(!/advanced instructions?/i.test(a.start + a.path), 'REQ-600: advanced instructions sit on the happy path');
    c.ok(a.shapes.length === 2, `REQ-600: the path step offers ${a.shapes.length} data paths, not 2`);
    const flow = sameFlowVerdict(a.shapes[0], a.shapes[1]);
    c.ok(flow.colour === 'GREEN', `REQ-600: Let Inspire decide and Let me choose do not lead to the same steps (${flow.colour}): ${flow.why}`);
    await page.screenshot({ path: `${a.out}/shots/REQ-600_${a.viewport || 'vp'}.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
