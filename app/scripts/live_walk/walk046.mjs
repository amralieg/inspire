// REQ-046: a vibe build that publishes v2+ with unmet asks says "v<N> is published ... with <k> unmet asks; v<live> stays live" on its card, never "held".
// Usage: --session <run id> --uc <use case id> [--asks <k from SQL>]. Prints the served script hashes so the caller compares them with the build.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-046', title: 'Published with unmet asks, previous version stays live', needs: ['session', 'uc'],
  route: (a) => `/#/build/${a.session}`,
  async steps(page) { await page.getByText(/stays live/i).first().waitFor({ timeout: 60000 }); },
  async expect(page, a) {
    const c = checks();
    const body = await page.locator('body').innerText();
    console.log(`scripts=${await page.evaluate(() => [...document.scripts].map((s) => s.src).filter(Boolean).join(',')).catch(() => '')}`);
    const m = body.match(/v(\d+) is published[^\n]*? with (\d+) unmet asks?; v(\d+) stays live/);
    console.log(`note=${m ? m[0] : 'none'}`);
    c.ok(!!m, 'no "vN is published ... with k unmet asks; vM stays live" note on the page');
    if (m && a.asks) c.ok(m[2] === String(a.asks), `card says ${m[2]} unmet asks, SQL says ${a.asks}`);
    c.ok(!/Newer version held/i.test(body.split(a.uc)[1]?.slice(0, 600) || ''), 'the card for the use case says held');
    return c.failures;
  },
};
main(spec, import.meta.url);
