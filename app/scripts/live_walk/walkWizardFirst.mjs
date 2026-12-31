// REQ-787, REQ-788, REQ-792 (Amr): on an installed build, step 1 of Start New Discovery asks business name, currency, optional profile; step 2 asks what to do; no time budget is offered.
import { checks, main } from './rowwalk.mjs';

async function openWizard(page) {
  await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
  await page.locator('[data-wiz-step="start"]').waitFor({ state: 'visible', timeout: 30000 });
}
const BUDGET = /time budget|time limit|stop after \d+ minutes/i;

export const spec787 = {
  id: 'REQ-787', title: 'No Discover time budget is offered', needs: [], route: () => '/#/home',
  async steps(page, a) {
    await openWizard(page);
    await page.getByLabel('Business Name').fill('Walk Co');
    const texts = [await page.locator('[role=dialog]').first().innerText()];
    await page.getByRole('button', { name: /^Next/ }).click(); await page.locator('[data-wiz-step="path"]').waitFor({ timeout: 20000 });
    texts.push(await page.locator('[role=dialog]').first().innerText());
    a.texts = texts;
  },
  async expect(page, a) { const c = checks(); c.ok(a.texts.length === 2 && a.texts.every((t) => !BUDGET.test(t)), 'a time budget is offered in step 1 or 2'); return c.failures; },
};

export const spec788 = {
  id: 'REQ-788', title: 'First page: business first, then currency, then optional profile', needs: [], route: () => '/#/home',
  async steps(page, a) {
    await openWizard(page);
    a.order = await page.evaluate(() => {
      const y = (el) => (el ? el.getBoundingClientRect().top : -1);
      const dlg = document.querySelector('[role=dialog]');
      const biz = dlg.querySelector('input[aria-label="Business Name"]');
      const cur = dlg.querySelector('#run-currency');
      const prof = [...dlg.querySelectorAll('label,span')].find((e) => /saved profile/i.test(e.textContent || '') && e.children.length < 3);
      return { biz: y(biz), cur: y(cur), prof: y(prof), firstField: dlg.querySelector('input,select,textarea')?.getAttribute('aria-label') || dlg.querySelector('input,select,textarea')?.id, bizFocused: document.activeElement === biz };
    });
    a.pills = await page.locator('ol[aria-label=Steps] li').allInnerTexts();
  },
  async expect(page, a) {
    const c = checks(); const o = a.order;
    c.ok(o.biz >= 0 && o.cur >= 0 && o.prof >= 0, `a field is missing ${JSON.stringify(o)}`);
    c.ok(o.biz < o.cur || (o.biz === o.cur), `business name is not above currency ${JSON.stringify(o)}`);
    c.ok(o.biz <= o.prof, `business name is not before profile ${JSON.stringify(o)}`);
    c.ok(o.firstField === 'Business Name', `first field is ${o.firstField}`);
    c.ok(/1\.\s*Start/.test(a.pills[0] || ''), `pill 1 is ${a.pills[0]}`);
    return c.failures;
  },
};

export const spec792 = {
  id: 'REQ-792', title: 'Step 1 business name, currency, optional profile (no danger sign); step 2 what would you like to do', needs: [], route: () => '/#/home',
  async steps(page, a) {
    await openWizard(page);
    const dlg = page.locator('[role=dialog]').first();
    a.s1 = { text: await dlg.innerText(), currency: await dlg.locator('#run-currency').count(), profileLabel: await dlg.getByText(/Load a saved profile \(optional\)/).count(),
      dangerNearProfile: await page.evaluate(() => { const l = [...document.querySelectorAll('label')].find((e) => /saved profile/i.test(e.textContent)); return l ? l.querySelectorAll('svg[class*=triangle],svg[class*=alert],[role=alert],[data-tone=danger]').length : -1; }) };
    await page.screenshot({ path: `${a.out}/shots/REQ-792_step1_${page.viewportSize().width}.png` }).catch(() => {});
    await dlg.getByLabel('Business Name').fill('Walk Co');
    await page.getByRole('button', { name: /^Next/ }).click(); await page.locator('[data-wiz-step="path"]').waitFor({ timeout: 20000 });
    a.s2 = await dlg.innerText();
  },
  async expect(page, a) {
    const c = checks();
    c.ok(/Your business/.test(a.s1.text), 'step 1 heading is not Your business');
    c.ok(a.s1.currency === 1, 'currency select missing on step 1');
    c.ok(a.s1.profileLabel === 1, 'profile (optional) missing on step 1');
    c.ok(a.s1.dangerNearProfile === 0, `danger sign near profile: ${a.s1.dangerNearProfile}`);
    c.ok(/What would you like to do\?/.test(a.s2), 'step 2 heading is not What would you like to do?');
    return c.failures;
  },
};
