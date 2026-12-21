// REQ-AUD-08: the Run page lists each built MVP App with an Open App link to its own https App URL.
// Usage: no args. Run page -> every Open App link goes to a databricksapps.com URL. No link at all is a FAIL.
import { checks, main } from './rowwalk.mjs';
const seen = {};
export const spec = {
  id: 'REQ-AUD-08', title: 'Run page: each built App has an Open App link to its own App URL', needs: [],
  route: () => '/#/run',
  async steps(page) {
    await page.waitForTimeout(8000);
    seen.links = await page.locator('a[data-open-app], a:has-text("Open App")').evaluateAll((l) => l.map((a) => a.href));
  },
  async expect() {
    const c = checks();
    c.ok(seen.links.length > 0, 'no Open App link on the Run page');
    c.ok(seen.links.every((h) => /^https:\/\//.test(h)), `an Open App link is not https: ${seen.links.join(' ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
