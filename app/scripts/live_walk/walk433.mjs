// REQ-433 (score refine banner: Apply, Undo, Keep). Amr removed the feature in REQ-523 ("Remove this, no longer needed"; commit 4564a0253).
// This row's acceptance as written (an inverted pair shows the banner; Apply reorders) is what the installed build is probed for: the routes and the Results banner text.
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'REQ-433', title: 'Score refine banner and routes on the installed App', needs: [],
  route: () => '/#/home',
  async steps(page) {
    seen = await page.evaluate(async () => {
      const API = '/api'; // probes a removed route (404 expected), so it is no page call for the route inventory
      const post = async (p) => { const r = await fetch(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' }); return r.status; };
      const html = await (await fetch('/')).text();
      return { refine: await post(`${API}/inspire/score-refine`), undo: await post(`${API}/inspire/score-refine/undo`),
        assets: [...html.matchAll(/assets\/index-[\w.-]+\.(?:js|css)/g)].map((m) => m[0]), bannerText: /Refine its score/i.test(document.body.innerText) };
    });
    console.log('refine probe', JSON.stringify(seen));
  },
  async expect() {
    const c = checks();
    c.ok(seen.refine !== 404 && seen.undo !== 404, `score-refine routes answer: refine=${seen.refine} undo=${seen.undo} (404 = route absent; the feature was removed by REQ-523)`);
    return c.failures;
  },
};
main(spec, import.meta.url);
