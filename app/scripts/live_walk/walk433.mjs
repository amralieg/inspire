// REQ-433 (score refine banner: Apply, Undo, Keep). Amr removed the feature in REQ-523 ("Remove this, no longer needed"; commit 4564a0253).
// This row's acceptance as written (an inverted pair shows the banner; Apply reorders) is what the installed build is probed for: the Review banner text; the routes went with the feature, so the App no longer serves them and the walk no longer names them.
import { checks, main } from './rowwalk.mjs';
let seen = {};
export const spec = {
  id: 'REQ-433', title: 'Score refine banner and routes on the installed App', needs: [],
  route: () => '/#/home',
  async steps(page) {
    seen = await page.evaluate(async () => {
      const html = await (await fetch('/')).text();
      return {
        assets: [...html.matchAll(/assets\/index-[\w.-]+\.(?:js|css)/g)].map((m) => m[0]), bannerText: /Refine its score/i.test(document.body.innerText) };
    });
    console.log('refine probe', JSON.stringify(seen));
  },
  async expect() {
    const c = checks();
    c.ok(!seen.bannerText, 'the score refine banner is gone (the feature and its routes were removed by REQ-523)');
    return c.failures;
  },
};
main(spec, import.meta.url);
