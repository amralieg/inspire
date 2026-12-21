// REQ-631: the saved-cost box on a finished run is green (the saving is good news). Not submitted yet: the walk runner is being fixed. Usage: --session <run id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-631', title: 'Run saved-cost box is green', needs: ['session'],
  route: () => '/#/runs',
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page, a) {
    const c = checks();
    const box = page.locator('[data-run-saved-cost]');
    if (!(await c.visible(box, 'no saved-cost box [data-run-saved-cost] on the runs page', 40000))) return c.failures;
    const rgb = await box.first().evaluate((el) => getComputedStyle(el).borderTopColor.match(/\d+/g).map(Number));
    c.ok(rgb[1] > rgb[0] && rgb[1] >= rgb[2], `saved-cost box border is not green: rgb(${rgb.join(',')})`);
    await page.screenshot({ path: `${a.out}/shots/REQ-631.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
