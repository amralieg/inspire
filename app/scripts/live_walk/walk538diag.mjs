// REQ-538 diagnostic: why does the Use cases list hold 20 [data-use-case-row] elements? Dumps the list region DOM counts after 5 s and after a scroll.
import { checks, main } from './rowwalk.mjs';
const probe = (page) => page.evaluate(() => {
  const reg = document.querySelector('[role="region"][aria-label="Use case list"]');
  const all = document.querySelectorAll('[data-use-case-row]');
  const inReg = reg ? reg.querySelectorAll('[data-use-case-row]').length : -1;
  const light = document.querySelectorAll('[data-row-light]').length;
  const keys = [...all].map((e) => e.getAttribute('data-row-key')).filter(Boolean);
  return { regionFound: !!reg, all: all.length, inRegion: inReg, light, uniqueKeys: new Set(keys).size, firstIdx: [...all].slice(0, 3).map((e) => e.textContent.slice(0, 30)), lastText: all.length ? all[all.length - 1].textContent.slice(0, 40) : '', listParentChildren: all[0] ? all[0].parentElement.children.length : -1 };
});
export const spec = {
  id: 'REQ-538diag', title: 'REQ-538 diagnostic: row count in the DOM', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.locator('[data-use-case-row]').first().waitFor({ state: 'visible', timeout: 60000 });
    spec.seen = { t0: await probe(page) };
    await page.waitForTimeout(5000); spec.seen.t5 = await probe(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(1500);
    spec.seen.scrolled = await probe(page);
    spec.seen.total = await page.evaluate(() => document.body.innerText.match(/(\d+)\s+use cases?/i)?.[0] || '');
  },
  async expect() { const c = checks(); c.ok(false, 'DIAG ' + JSON.stringify(spec.seen)); return c.failures; },
};
main(spec, import.meta.url);
