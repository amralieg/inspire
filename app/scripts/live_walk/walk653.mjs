// REQ-653: value wizard text is at least 14px body and 16px for the step question (Amr: "tiny fint").
// Read only. Usage: --session <session id> [--uc <use case title>]. Visits every page; each has one [data-step-question] at >= 16px and no visible text node under 14px (svg labels excluded).
import { checks, main } from './rowwalk.mjs';
import { openValueDialog, eachPage } from './walkValueDialog.mjs';
export const spec = {
  id: 'REQ-653', title: 'Value wizard text is >= 14px, step questions >= 16px', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const d = await openValueDialog(page, a); a.pages = [];
    await eachPage(page, d, async (dd, name) => {
      a.pages.push({ name, ...(await dd.evaluate((root) => {
        const q = [...root.querySelectorAll('[data-step-question]')];
        const small = [...root.querySelectorAll('*')].filter((e) => e.offsetParent && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !e.closest('svg') && parseFloat(getComputedStyle(e).fontSize) < 14).map((e) => `${e.tagName}:${e.textContent.trim().slice(0, 24)}:${getComputedStyle(e).fontSize}`);
        return { questions: q.length, qSize: q[0] ? parseFloat(getComputedStyle(q[0]).fontSize) : 0, small: small.slice(0, 5) };
      })) });
    });
  },
  async expect(page, a) {
    const c = checks(); const pages = a.pages || [];
    c.ok(pages.length >= 3, `too few pages seen: ${JSON.stringify(pages)}`);
    for (const p of pages) {
      c.ok(p.questions === 1, `${p.name}: ${p.questions} [data-step-question], want 1`);
      c.ok(p.qSize >= 16, `${p.name}: question is ${p.qSize}px, want >= 16`);
      c.ok(!p.small.length, `${p.name}: text under 14px: ${p.small.join(', ')}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
