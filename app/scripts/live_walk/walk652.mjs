// REQ-652: every value wizard step shows one plain business question plus an explainer and an example (Amr: "the value wizard has no question for the customer").
// Read only. Usage: --session <session id> [--uc <use case title>]. Visits every page; verdict per page from questionCheck.mjs.
import { checks, main } from './rowwalk.mjs';
import { openValueDialog, eachPage } from './walkValueDialog.mjs';
import { questionFailures } from './questionCheck.mjs';
export const spec = {
  id: 'REQ-652', title: 'Every value wizard step has one plain question, an explainer and an example', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const d = await openValueDialog(page, a); a.pages = [];
    await eachPage(page, d, async (dd, name) => {
      a.pages.push({ name, ...(await dd.evaluate((root) => {
        const vis = (sel) => [...root.querySelectorAll(sel)].filter((e) => e.offsetParent);
        const t = (sel) => (vis(sel)[0]?.textContent || '').trim();
        return { questions: vis('[data-step-question]').length, question: t('[data-step-question]'), explainers: vis('[data-step-explainer]').length, explainer: t('[data-step-explainer]'), examples: vis('[data-step-example]').length, example: t('[data-step-example]') };
      })) });
    });
  },
  async expect(page, a) {
    const c = checks(); const pages = a.pages || [];
    c.ok(pages.length >= 3, `too few pages seen: ${JSON.stringify(pages)}`);
    for (const p of pages) for (const why of questionFailures(p)) c.ok(false, why);
    return c.failures;
  },
};
main(spec, import.meta.url);
