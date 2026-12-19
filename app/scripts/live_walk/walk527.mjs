// REQ-527 + REQ-543 (REQ-1202): the generated App's new design renders, the first-start "Make it yours" questions (3) open and store, and the guided tour has at most 5 stops.
// Usage: --genapp <generated App URL>. The walk token must be allowed on the generated App. ?onboard=1 asks the questions in an automated browser (onboardDue).
import { checks, main } from './rowwalk.mjs';
import { BAD } from './walk634.mjs';
export const MAX_STOPS = 5;
export const QUESTION_COUNT = 3;
// An automated browser is never asked or toured by itself (onboardDue, tourDue): ?onboard=1 asks the questions, ?tour=auto lets the tour open after them.
export const withOnboard = (u) => `${u.replace(/[#?].*$/, '').replace(/\/$/, '')}/?onboard=1&tour=auto`;
export const spec = {
  id: 'REQ-527-543', title: 'Generated App design, Make it yours questions, tour of 5 stops or fewer', needs: ['genapp'],
  route: () => '/#/home',
  async steps(page, a) { await page.goto(withOnboard(a.genapp), { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(6000); },
  async expect(page) {
    const c = checks();
    const dlg = page.locator('[data-onboarding] [role=dialog][aria-label="Make it yours"]');
    // REQ-543: three questions, one at a time, each with options; Done stores them.
    if (await c.visible(dlg, 'REQ-543: the Make it yours dialog does not open on a first start')) {
      let asked = 0;
      while (asked < QUESTION_COUNT + 3 && await dlg.count()) {
        asked++;
        c.ok(await dlg.locator('[data-onb-q]').count() === 1, `REQ-543: question ${asked} is not shown alone`);
        c.ok(await dlg.locator('[role=radio]').count() >= 2, `REQ-543: question ${asked} has no options`);
        await dlg.locator('[data-onb-next]').click({ timeout: 4000 }).catch(() => {});
        await page.waitForTimeout(300);
      }
      c.ok(asked === QUESTION_COUNT, `REQ-543: ${asked} questions were asked, not ${QUESTION_COUNT}`);
      await dlg.waitFor({ state: 'detached', timeout: 8000 }).catch(() => c.failures.push('REQ-543: the dialog stays open after the last question'));
    }
    // REQ-543: the tour (help defaults to Show me around) opens by itself and has at most 5 stops.
    const tour = page.locator('[data-tour-on]');
    // The .tour wrapper holds only position:fixed children (zero box, never "visible"): wait on the Next button inside it.
    if (await c.visible(tour.locator('[data-tour-next]'), 'REQ-543: the guided tour does not start after Make it yours')) {
      let stops = 1;
      for (; stops <= 12; stops++) {
        const next = page.locator('[data-tour-next]');
        const finish = /^Done$/i.test(((await next.innerText().catch(() => '')) || '').trim());
        await next.click({ timeout: 8000 }).catch(() => {});
        await page.waitForTimeout(500);
        if (finish) break;
      }
      c.ok(stops <= MAX_STOPS, `REQ-543: the tour has ${stops} stops, more than ${MAX_STOPS}`);
      c.ok(await tour.count() === 0, 'REQ-543: the tour does not close on its last stop');
    }
    // REQ-543: the same three answers are changeable in Settings.
    await page.locator('[data-tour="settings"]').first().click({ timeout: 8000 }).catch(() => c.failures.push('REQ-543: no avatar menu to open Settings'));
    await page.getByRole('menuitem', { name: /Settings/ }).first().click({ timeout: 8000 }).catch(() => c.failures.push('REQ-543: no Settings entry in the menu'));
    await page.waitForTimeout(1500);
    const group = page.locator('[data-group="make_it_yours"]');
    if (await c.visible(group, 'REQ-543: Settings has no Make it yours group')) c.ok(await group.locator('select').count() === QUESTION_COUNT, `REQ-543: Make it yours in Settings does not hold ${QUESTION_COUNT} choices`);
    // REQ-527: the new design renders without defect text, with something to read and to click, and no sideways scroll.
    const body = (await page.locator('body').innerText()).trim();
    c.ok(body.length > 100, 'REQ-527: the generated App page is (nearly) empty');
    const m = BAD.exec(body); c.ok(!m, `REQ-527: defect text "${m && m[0]}" on the page`);
    c.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'REQ-527: sideways scroll');
    c.ok(await page.getByRole('button').count() + await page.getByRole('link').count() > 0, 'REQ-527: nothing to click');
    return c.failures;
  },
};
main(spec, import.meta.url);
