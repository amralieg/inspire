// REQ-766: in a built MVP App the work page opens One by one (Page.jsx focusBar, shown when the page has a focus_spec), steps Next/Back/Skip item, and Mark done moves to the next item.
// Usage: WALK_APP = the built MVP App URL; optional --page PAGE_ID. A missing control is FAIL.
import { checks, main } from './rowwalk.mjs';
const wizard = (p) => p.locator('section[data-focus]');
const btn = (p, name) => p.getByRole('button', { name, exact: true });
const count = (p) => p.locator('[data-focus-count]').first().innerText().then((t) => t.trim()).catch(() => '');
export const spec = {
  id: 'REQ-766',
  title: 'One by one mode and Mark done in the built MVP App',
  route: (a) => '/',
  async steps(page, a) {
    let pid = a.page;
    if (!pid) { const j = await page.evaluate(async () => (await fetch('/api/app')).json()); pid = j.pages?.[0]?.id; a.pid = pid; a.pages = (j.pages || []).map((p) => `${p.id}:${p.focus_spec ? 'focus' : 'nofocus'}`).join(','); }
    await page.goto(`${page.url().split('#')[0]}#/${encodeURIComponent(pid)}/work`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(6000);
    // A large queue defaults to All records (resolveWorkMode auto); the focusBar toggle is how One by one is entered, so press it when it is not already pressed.
    const toggle = page.getByRole('button', { name: 'One by one', exact: true }).first();
    await toggle.waitFor({ timeout: 90000 }).catch(() => {});
    if (await toggle.count() && await toggle.getAttribute('aria-pressed') !== 'true') { await toggle.click(); await page.waitForTimeout(2000); a.clickedToggle = true; }
    await wizard(page).waitFor({ timeout: 45000 }).catch(() => {});
    a.first = await count(page);
    if (await btn(page, 'Next').count()) { await btn(page, 'Next').click(); await page.waitForTimeout(800); a.stepAfterNext = await page.locator('[data-focus-step]').getAttribute('data-step-id'); await btn(page, 'Back').click(); await page.waitForTimeout(800); }
    // A focus spec may name its own decide choices (the page then shows no 'Mark done'); the first choice of the decide group is the same step then.
    let done = btn(page, 'Mark done');
    if (!await done.count()) { done = page.locator('[data-focus-decide] button').first(); a.decideLabel = (await done.innerText().catch(() => '')).split('\n')[0].trim(); }
    if (await done.count()) { await done.click(); await page.waitForTimeout(4000); a.second = await count(page); }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(await wizard(page).count(), `no One by one wizard on the work page (pages: ${a.pages || a.page})`);
    c.ok(/^Item 1 of \d+$/.test(a.first || ''), `count before ${JSON.stringify(a.first)}`);
    c.ok(await page.getByRole('button', { name: 'One by one', exact: true }).getAttribute('aria-pressed').catch(() => null) === 'true', 'One by one is not pressed');
    c.ok(a.stepAfterNext && a.stepAfterNext !== 's1', `Next did not move the step (${a.stepAfterNext})`);
    // The Open tab drops a decided record, so the next item is either "Item 2 of N" (kept in the queue) or "Item 1 of N-1" (left it).
    const at = (t) => (/^Item (\d+) of (\d+)$/.exec(t || '') || []).slice(1).map(Number);
    const [i1, n1] = at(a.first); const [i2, n2] = at(a.second);
    c.ok(i2 === i1 + 1 || (i2 === i1 && n2 === n1 - 1), `Mark done did not move to the next item (${JSON.stringify(a.first)} -> ${JSON.stringify(a.second)})`);
    return c.failures;
  },
};
main(spec, import.meta.url);
