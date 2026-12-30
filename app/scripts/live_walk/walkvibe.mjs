// REQ-189-VIBE (REQ-1085): add a vibe in "Add or change features": the Add vibe button takes the words and lists them under "Changes waiting"; no error alert. Never presses Rebuild.
// Usage: --app-url URL --session <run id> [--uc <use case id>] --vp desktop|laptop
import { checks, main, buildRoute, openFeatures } from './rowwalk.mjs';
export const WORDS = 'Walk check: show the totals in a bar chart';
export const spec = {
  id: 'REQ-189-VIBE', title: 'Vibe: Add vibe lists the words under Changes waiting', needs: ['session'],
  route: buildRoute,
  async steps(page) {
    await openFeatures(page);
    const d = page.locator('[data-vibe-features-dialog]');
    await d.locator('[data-vibe-box="mvp"] textarea, [data-vibe-box="mvp"] [contenteditable]').first().fill(WORDS);
    await d.getByRole('button', { name: /Add vibe/ }).click();
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[data-vibe-features-dialog]');
    if (!(await c.visible(d, 'features dialog not open'))) return c.failures;
    const waiting = d.locator('section[aria-label="Changes waiting"]');
    if (await c.visible(waiting, 'Changes waiting section missing')) c.ok(/bar chart/.test(await waiting.innerText()), 'the added vibe is not listed under Changes waiting');
    c.ok(await d.locator('[role=alert]').count() === 0, 'features dialog shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
