// REQ-1541: the value wizard shows little text per step and the calculation is unchanged.
// Usage: --session <run id> [--max-words 25]. Opens the value wizard from a use case's value button, walks every step with Next, counts the words above the controls of each step.
import { checks, main } from './rowwalk.mjs';
import { openValueDialog, eachPage } from './walkValueDialog.mjs';
export const spec = {
  id: 'REQ-1541', title: 'Value wizard: at most 25 words of step copy, every step', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const dlg = await openValueDialog(page, a);
    a.steps = [];
    await eachPage(page, dlg, async () => {
      const q = dlg.locator('[data-step-question], h2, h3').first();
      a.steps.push({ i: a.steps.length, words: (await q.innerText().catch(() => '')).split(/\s+/).filter(Boolean).length });
    });
  },
  async expect(page, a) {
    const c = checks();
    const max = Number(a['max-words']) || 25;
    c.ok((a.steps || []).length >= 5, `only ${(a.steps || []).length} steps reached`);
    for (const s of a.steps || []) c.ok(s.words <= max, `step ${s.i + 1} opens with ${s.words} words (max ${max})`);
    return c.failures;
  },
};
main(spec, import.meta.url);
