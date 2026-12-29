// REQ-648 live walk: the Runs page has an Active and a Deferred tab, and its top names the next best run and why.
// Usage: --hash <built index asset hash> --active <n> --deferred <n> (the same two numbers from SQL on __inspire_run_plans, archived runs left out).
// Clicks: open #/runs; read both tab counts; click Deferred and read its rows; click Active again.
import { checks, main } from './rowwalk.mjs';

const count = (t) => { const m = /\((\d+)\)/.exec(t || ''); return m ? Number(m[1]) : null; };

export const spec = {
  id: 'REQ-648', title: 'Runs page: Active and Deferred tabs, and the next best run with its benefit', needs: [],
  route: () => '/#/runs',
  async steps(page) {
    await page.locator('[data-runs-tab=active]').waitFor({ state: 'visible', timeout: 90000 });
    await page.waitForTimeout(2000);
  },
  async expect(page, a) {
    const c = checks();
    const served = await page.evaluate(() => { const el = [...document.scripts].find((x) => /\/assets\/index-[^/]+\.js/.test(x.src)); return el ? el.src.split('/').pop() : ''; });
    console.log(`REQ-648 served asset ${served}`);
    if (a.hash) c.ok(served.includes(a.hash), `served asset ${served} != built hash ${a.hash}`);
    const active = page.locator('[data-runs-tab=active]'); const deferred = page.locator('[data-runs-tab=deferred]');
    await c.visible(active, 'Active tab is not visible'); await c.visible(deferred, 'Deferred tab is not visible');
    const nActive = count(await active.innerText().catch(() => '')); const nDeferred = count(await deferred.innerText().catch(() => ''));
    c.ok(nActive !== null && nDeferred !== null, `tab counts unreadable: ${nActive} / ${nDeferred}`);
    c.ok((await active.getAttribute('aria-selected')) === 'true', 'Active is not the tab selected on open');
    if (a.active !== undefined) c.ok(String(nActive) === String(a.active), `Active count ${nActive} != SQL ${a.active}`);
    if (a.deferred !== undefined) c.ok(String(nDeferred) === String(a.deferred), `Deferred count ${nDeferred} != SQL ${a.deferred}`);
    const rowsOf = () => page.locator('[data-run-row]').count();
    c.ok((await rowsOf()) === nActive, `Active tab shows ${await rowsOf()} rows, its count says ${nActive}`);
    const next = page.locator('[data-next-best-run]');
    if (nActive + nDeferred > 0) await c.visible(next, 'no "Next best run" line at the top of the Runs page');
    await deferred.click(); await page.waitForTimeout(1500);
    c.ok((await deferred.getAttribute('aria-selected')) === 'true', 'clicking Deferred did not select it');
    c.ok((await rowsOf()) === nDeferred, `Deferred tab shows ${await rowsOf()} rows, its count says ${nDeferred}`);
    await active.click(); await page.waitForTimeout(1000);
    c.ok((await active.getAttribute('aria-selected')) === 'true', 'clicking Active did not select it');
    console.log(`REQ-648 seen: active=${nActive} deferred=${nDeferred} next=${(await next.first().innerText().catch(() => '')).slice(0, 160)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
