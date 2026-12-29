import { checks, main } from './rowwalk.mjs';
export const REFUSAL = /Only the owners of this use case/;
export const spec = {
  id: 'REQ-083', title: 'Non-owner: reported-issue actions are refused naming the owners', needs: ['session', 'uc', 'database', 'warehouse'],
  route: (a) => `/#/build/${a.session}/${a.uc}`,
  async steps(page, a) {
    await page.waitForTimeout(4000);
    const q = new URLSearchParams({ inspire_database: a.database, warehouse_id: a.warehouse, session_id: String(a.session), use_case_id: String(a.uc) }).toString();
    a.refusals = [];
    for (const [path, body] of [['status', { feedback_id: a.feedback || 'walk', status: 'closed', vibe_text: '' }], ['vibe', { feedback_id: a.feedback || 'walk' }]]) {
      a.refusals.push(await page.evaluate(async ([u, b]) => {
        const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
        return { status: r.status, text: (await r.text()).slice(0, 400) };
      }, [`/api/inspire/implement/feedback/${path}?${q}`, body]));
    }
  },
  async expect(page, a) {
    const c = checks();
    const got = a.refusals || [];
    c.ok(got.length === 2, 'the non-owner refusal was not probed on both feedback routes');
    for (const r of got) {
      c.ok(r.status === 403, `a non-owner reported-issue action answered ${r.status}, not 403`);
      c.ok(REFUSAL.test(r.text || ''), `the refusal does not name the owners: ${(r.text || '').slice(0, 120)}`);
    }
    c.ok(await page.locator('body').innerText().then((t) => t.trim().length > 0), 'the page is blank for the non-owner');
    return c.failures;
  },
};
main(spec, import.meta.url);
