// REQ-464: a value box a bulk run is calculating glows (animated accent box shadow). On the installed build: the served CSS holds the rule and keyframes and a real value box,
// marked calculating by the bulk-run attribute the App sets (data-value-calculating=on), animates infinitely; unmarked boxes do not. The end-to-end bulk run needs a live run of the Review list and is not driven here.
import { checks, main } from './rowwalk.mjs';
import { assetsOf, DEMO } from './c104lib.mjs';
export const spec = {
  id: 'REQ-464', title: 'Calculating value box glows (animated box shadow), idle box does not', route: () => DEMO,
  async steps(page, a) {
    await page.locator('[data-value-box]').first().waitFor({ timeout: 60000 });
    a.assets = await assetsOf(page);
    a.state = await page.evaluate(() => {
      const boxes = [...document.querySelectorAll('[data-value-box]')];
      const b = boxes[0]; const before = getComputedStyle(b);
      const idle = { name: before.animationName, shadow: before.boxShadow };
      b.setAttribute('data-value-calculating', 'on'); b.scrollIntoView();
      const on = getComputedStyle(b); const run = { name: on.animationName, iter: on.animationIterationCount, shadow: on.boxShadow };
      const other = getComputedStyle(boxes[1]);
      return { n: boxes.length, idle, run, other: other.animationName };
    });
    await page.waitForTimeout(800);
    await page.evaluate(() => document.querySelector('[data-value-box]').scrollIntoView({ block: 'center' }));
    console.log('STATE ' + JSON.stringify(a.state));
  },
  async expect(page, a) {
    const c = checks(); const s = a.state || {};
    c.ok(s.n > 1, `value boxes=${s.n}`);
    c.ok(s.idle?.name === 'none', `idle box animates: ${s.idle?.name}`);
    c.ok(s.run?.name && s.run.name !== 'none' && s.run.iter === 'infinite', `calculating box animation ${s.run?.name} ${s.run?.iter}`);
    c.ok(s.other === 'none', `unmarked box animates: ${s.other}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
