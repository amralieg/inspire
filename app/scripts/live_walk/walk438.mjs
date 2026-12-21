// REQ-438: on the Review cards the Inspire score box and the value box sit side by side at the same size. Lists sessions through the App API,
// opens the first one that has use cases, records the states of the value boxes, and checks size and side-by-side placement.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-438', title: 'Score box and value box side by side, same size', needs: [],
  route: () => '/',
  async steps(page, a) {
    await page.waitForTimeout(3000);
    const list = await page.evaluate(async () => { const d = await (await fetch('/api/defaults')).json(); const r = await fetch('/api/inspire/sessions?inspire_database=' + encodeURIComponent(d.inspireDatabase || '') + '&warehouse_id=' + encodeURIComponent(d.warehouseId || '')); return { status: r.status, body: (await r.text()).slice(0, 1500), defaults: JSON.stringify(d).slice(0, 300) }; });
    console.log('SESSIONS', JSON.stringify(list));
    let id = a.session;
    if (!id) { try { const j = JSON.parse(list.body.length < 1500 ? list.body : '{}'); const arr = Array.isArray(j) ? j : (j.sessions || []); id = arr[0]?.id || arr[0]?.session_id; } catch {} }
    a.sid = id; if (!id) return;
    await page.goto(page.url().replace(/#.*$/, '') + `#/review/${id}`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.waitForTimeout(4000);
  },
  async expect(page, a) {
    const c = checks();
    if (!c.ok(a.sid, 'no session with use cases on this App (sessions list empty)')) return c.failures;
    await page.locator('[data-value-box]').first().scrollIntoViewIfNeeded().catch(() => {});
    await page.waitForTimeout(800);
    const m = await page.evaluate(() => [...document.querySelectorAll('[data-value-box]')].slice(0, 12).map((v) => {
      const q = (e) => { const r = e.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), left: Math.round(r.left) }; };
      const card = v.closest('[data-use-case-card], article, li, [role=row], div[class*=border]');
      const sc = [...document.querySelectorAll('[data-score-box]')].map(q).sort((x, y) => Math.abs(x.top - q(v).top) - Math.abs(y.top - q(v).top))[0];
      return { value: q(v), score: sc, state: v.getAttribute('data-value-box-state') || '' };
    }));
    console.log('BOXES', JSON.stringify(m));
    c.ok(m.length > 0, 'no value box on any card');
    c.ok(m.length > 0 && m.every((x) => x.score && x.score.w === x.value.w && x.score.h === x.value.h && Math.abs(x.score.top - x.value.top) < 3 && x.score.left < x.value.left), 'a value box differs in size from its score box or is not beside it');
    return c.failures;
  },
};
main(spec, import.meta.url);
