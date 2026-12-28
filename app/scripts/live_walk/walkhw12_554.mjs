// hw12 (REQ-554): on the Build tab of a run with a live build, the header shows one dismissible "Next best use case to build" line;
// Open goes to that use case; Dismiss hides it. Also records the served asset hash (a build check) and the nudge's named use case.
// Usage: --session <run id with at least one built use case and one unbuilt> --built-hash <index-XXXX.js of the build>
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-554', title: 'Build tab shows the next-best-use-case nudge; Open navigates; Dismiss hides', needs: ['session'],
  route: (a) => `/#/build/${a.session}`,
  async steps(page, a) {
    a.served = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((s) => s.getAttribute('src')).filter((s) => /index-/.test(s)).join(','));
    a.bodies = [];
    page.on('response', async (r) => { if (r.status() >= 400) a.bodies.push(`${r.status()} ${new URL(r.url()).pathname}: ${(await r.text().catch(() => '')).slice(0, 300)}`); });
    const n = page.locator('[data-next-build-nudge]').first();
    await n.waitFor({ state: 'visible', timeout: 60000 });
    a.text = (await n.innerText()).replace(/\s+/g, ' ');
    a.openId = await page.locator('[data-next-build-open]').first().getAttribute('data-next-build-open');
    const btn = page.locator('[data-next-build-open]').first();
    a.probe = await btn.evaluate((el) => { const r = el.getBoundingClientRect(); const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return { rect: [r.x, r.y, r.width, r.height].map(Math.round), top: top ? `${top.tagName}.${String(top.className).slice(0, 80)}|${(top.innerText || '').slice(0, 60)}` : null, same: el.contains(top) }; });
    try { await btn.click({ timeout: 8000 }); } catch (e) { a.clickError = String(e.message).slice(0, 600); return; }
    await page.waitForTimeout(3000);
    a.hash = await page.evaluate(() => window.location.hash);
    // Dismiss only when the nudge is still on screen after Open (it is remembered per run).
    const again = page.locator('[data-next-build-dismiss]').first();
    a.dismissible = (await again.count()) > 0;
    if (a.dismissible) { await again.click(); await page.waitForTimeout(1000); a.goneAfterDismiss = (await page.locator('[data-next-build-nudge]').count()) === 0; }
  },
  async expect(page, a) {
    const c = checks();
    console.log(`HW12 probe=${JSON.stringify(a.probe)} clickError=${a.clickError} bodies=${JSON.stringify(a.bodies)}`);
    console.log(`HW12 served=${a.served} nudge="${a.text}" open=${a.openId} hash=${a.hash} dismissible=${a.dismissible} gone=${a.goneAfterDismiss}`);
    c.ok(/Next best use case to build: \S+/.test(a.text || ''), `nudge text wrong: ${a.text}`);
    c.ok(a.openId && (a.hash || '').includes(a.openId), `Open did not go to ${a.openId}: ${a.hash}`);
    c.ok(a.dismissible && a.goneAfterDismiss, 'Dismiss did not hide the nudge');
    if (a['built-hash']) c.ok((a.served || '').includes(a['built-hash']), `served ${a.served} != built ${a['built-hash']}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
