// REQ-538: Help me choose on the Use cases page (live). The counter falls from the run's total to the number of use cases tied to the picked goal, Done lists exactly that many rows under a banner, Start over and Show all restore the full list.
// Usage: --session <finished run id> --total <N from SQL count of the run's use cases> --goal "<goal label>" --goalcount <M from SQL: use cases whose goals list holds it>
import { checks, main } from './rowwalk.mjs';
const rows = (page) => page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');
const dialog = (page) => page.getByRole('dialog', { name: 'Help me choose' });
// The list mounts rows as the page scrolls: scroll to the end until the count stops growing.
// REQ-AUD-01: the list opens on the value shortlist (20 rows) with a "Show all N" button; the walk presses it so the row count is the whole list, as the SQL count is.
async function allRows(page) {
  const showAll = page.getByRole('button', { name: /^Show all \d+$/ });
  if (await showAll.count()) await showAll.first().click().catch(() => {});
  await page.waitForTimeout(500);
  let prev = -1, n = await rows(page).count();
  for (let i = 0; i < 12 && n !== prev; i++) { prev = n; await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(700); n = await rows(page).count(); }
  await page.evaluate(() => window.scrollTo(0, 0));
  return n;
}
const countIs = (page, n) => page.waitForFunction((w) => document.querySelector('[data-help-count]')?.textContent.trim() === String(w), n, { timeout: 15000 });
export const spec = {
  id: 'REQ-538', title: 'Help me choose: counter falls, Done lists exactly the picked rows, Start over and Show all restore', needs: ['session', 'total', 'goal', 'goalcount'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await rows(page).first().waitFor({ state: 'visible', timeout: 60000 });
    await page.waitForTimeout(2500);
    spec.seen = { rowsBefore: await allRows(page) };
    const more = page.getByRole('button', { name: /^Advanced/ });
    if ((await more.getAttribute('aria-expanded')) !== 'true') await more.click();
    await page.getByRole('button', { name: 'Help me choose' }).click();
    await dialog(page).waitFor({ timeout: 15000 });
    spec.seen.counterOpen = (await page.locator('[data-help-count]').first().innerText()).trim();
    await countIs(page, a.total).catch(() => {});
    spec.seen.counterAtTotal = (await page.locator('[data-help-count]').first().innerText()).trim();
    await dialog(page).locator(`[data-help-option="${a.goal}"]`).click();
    await countIs(page, a.goalcount).catch(() => {});
    spec.seen.counterAfterGoal = (await page.locator('[data-help-count]').first().innerText()).trim();
    spec.seen.trail = (await dialog(page).locator('[data-help-trail]').innerText().catch(() => '')).replace(/\s+/g, ' ');
    await dialog(page).getByRole('button', { name: 'Done' }).click();
    await dialog(page).waitFor({ state: 'detached', timeout: 15000 });
    await page.waitForTimeout(1000);
    spec.seen.rowsAfterDone = await allRows(page);
    spec.seen.banner = (await page.locator('[data-help-banner]').innerText().catch(() => '')).replace(/\s+/g, ' ');
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/REQ-538_picked_${page.viewportSize().width}.png` }).catch(() => {});
    await page.locator('[data-help-banner]').getByRole('button', { name: 'Start over' }).click();
    await dialog(page).waitFor({ timeout: 15000 });
    await countIs(page, a.total).catch(() => {});
    spec.seen.counterAfterStartOver = (await page.locator('[data-help-count]').first().innerText()).trim();
    spec.seen.pressedAfterStartOver = await dialog(page).locator('[aria-pressed="true"]').count();
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached', timeout: 15000 });
    await page.locator('[data-help-banner]').getByRole('button', { name: 'Show all use cases' }).click();
    await page.locator('[data-help-banner]').waitFor({ state: 'detached', timeout: 15000 });
    await page.waitForTimeout(800);
    spec.seen.rowsAfterShowAll = await allRows(page);
    console.log('SEEN ' + JSON.stringify(spec.seen));
  },
  async expect(page, a) {
    const c = checks(); const s = spec.seen || {};
    const T = Number(a.total), M = Number(a.goalcount);
    c.ok(s.rowsBefore === T, `list shows ${s.rowsBefore} rows, SQL says ${T}`);
    c.ok(s.counterAtTotal === String(T), `wizard counter at start ${s.counterAtTotal}, SQL ${T}`);
    c.ok(s.counterAfterGoal === String(M), `counter after goal ${s.counterAfterGoal}, SQL ${M}`);
    c.ok(s.rowsAfterDone === M, `Done lists ${s.rowsAfterDone} rows, SQL ${M}`);
    c.ok(new RegExp(`Picked for you: ${M} of ${T}`).test(s.banner || ''), `banner "${s.banner}"`);
    c.ok(s.counterAfterStartOver === String(T) && s.pressedAfterStartOver === 0, `Start over: counter ${s.counterAfterStartOver}, pressed ${s.pressedAfterStartOver}`);
    c.ok(s.rowsAfterShowAll === T, `Show all lists ${s.rowsAfterShowAll} rows, SQL ${T}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
