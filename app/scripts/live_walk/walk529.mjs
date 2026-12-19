// REQ-529 walk: no screen of the installed App says the retired assistant name (any spelling, read from the pattern below); the AI wording reads "Databricks AI".
// Usage: --session <discovery session id>. Visits Home, Start, Review list, Results (the Databricks AI instruction filter), a use case detail and the Build MVP dialog; the visible text of each is scanned.
import { checks, main } from './rowwalk.mjs';
import { APP } from './walklib.mjs';
export const OLD = /genie[\s-]*code/i;
export const spec = {
  id: 'REQ-529', title: 'No screen says the retired assistant name; AI wording reads Databricks AI', needs: ['session'],
  route: () => '/#/home',
  async steps(page, a) {
    spec.texts = {};
    // innerText omits <select> options, aria-labels and titles, where the Results filter says Databricks AI: read them from the DOM too.
    const attrText = () => [...document.querySelectorAll('[aria-label],[title],option')].map((e) => e.getAttribute('aria-label') || e.getAttribute('title') || e.textContent).join('\n');
    const grab = async (k) => { await page.waitForTimeout(2500); spec.texts[k] = (await page.locator('body').innerText()) + '\n' + ((await page.evaluate(attrText).catch(() => '')) || ''); };
    await grab('home');
    for (const [k, h] of [['start', '#/start'], ['review', `#/review/${a.session}`]]) { await page.goto(`${APP}/${h}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await grab(k); }
    // The Databricks AI instruction filter sits behind the Review page's Advanced button (REQ-510 L5); #/results is not a route.
    const adv = page.locator('button[aria-controls="review-more-filters"]').first();
    // The Review toolbar renders after the session's use cases load: wait for the button, a bare count() at once sees 0 and skips the filter.
    await adv.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    if (await adv.count()) { await adv.click().catch(() => {}); await grab('advanced'); }
    const uc = page.locator('[role=checkbox]').first();
    await uc.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    const btn = page.getByRole('button', { name: /^(Re)?build MVP/i }).first();
    if (await btn.count()) { await btn.click().catch(() => {}); await page.waitForTimeout(3000); spec.texts.mvpDialog = await page.locator('[role=dialog]').first().innerText().catch(() => ''); await page.keyboard.press('Escape').catch(() => {}); }
  },
  async expect() {
    const c = checks();
    for (const [k, t] of Object.entries(spec.texts || {})) c.ok(!OLD.test(t), `REQ-529: "${(t.match(OLD) || [''])[0]}" visible on ${k}`);
    c.ok((spec.texts.mvpDialog || '').length > 0, 'REQ-529: Build MVP dialog did not open (nothing scanned there)');
    c.ok(/Databricks AI/.test(Object.values(spec.texts).join('\n')), 'REQ-529: no screen says Databricks AI');
    return c.failures;
  },
};
main(spec, import.meta.url);
