// REQ-653: Value wizard text is at least 14 px body, 16 px questions. Opens the Value dialog on a use case and measures the computed font size of every visible text node in it.
// Usage (submit_walk.py): walk653.mjs q653 -- --session <run id> --uc <use case title>
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const MIN_BODY_PX = 14;
export const MIN_QUESTION_PX = 16;
// Chart axis ticks are decorative (aria-hidden) and not body text or questions.
export const sizes = () => [...document.querySelectorAll('[role=dialog] *')].filter((el) => {
  if (el.closest('[aria-hidden=true]') || !el.offsetParent) return false;
  return [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
}).map((el) => ({ t: el.textContent.trim().slice(0, 40), px: parseFloat(getComputedStyle(el).fontSize), q: el.hasAttribute('data-step-question') }));
export const spec = {
  id: 'REQ-653', title: 'Value wizard text is at least 14 px, questions 16 px', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByText(a.uc, { exact: true }).first().click();
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    await page.locator('[role=dialog]').waitFor({ timeout: 20000 });
    const next = page.getByRole('button', { name: /^Next/ }).first();
    for (let i = 0; i < 6; i++) {
      page.__sizes = [...(page.__sizes || []), ...(await page.evaluate(sizes))];
      if (!(await next.isVisible().catch(() => false)) || !(await next.isEnabled().catch(() => false))) break;
      await next.click(); await page.waitForTimeout(1500);
    }
  },
  async expect(page) {
    const c = checks(); const all = page.__sizes || [];
    c.ok(all.length > 5, `only ${all.length} text nodes measured`);
    const small = all.filter((s) => s.px < MIN_BODY_PX);
    c.ok(!small.length, `text under ${MIN_BODY_PX}px: ${small.slice(0, 5).map((s) => `${s.px}px "${s.t}"`).join('; ')}`);
    const q = all.filter((s) => s.q && s.px < MIN_QUESTION_PX);
    c.ok(!q.length, `question under ${MIN_QUESTION_PX}px: ${q.slice(0, 3).map((s) => `${s.px}px "${s.t}"`).join('; ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
