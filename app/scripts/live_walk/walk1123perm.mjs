// REQ-1123 (permission dialog half): the Permission Required dialog's Copy button puts the GRANT statements, one per line each ending in ";", on the real clipboard,
// and the statement box is a scrollable box (max height, scrolls) so a long list never pushes the buttons off screen.
// The first request of each of every distinct app API path is answered once with a 403 carrying 14 grants (a fixture, declared in expectedBad); everything after is the shipped App: dialog, Advanced, SQL, Copy.
// Usage: no arguments. Two viewports (1440x900, 1280x800) from rowwalk.mjs.
import { checks, main } from './rowwalk.mjs';
import { permissionStatement } from './permissionStatements.mjs';

const STATEMENTS = Array.from({ length: 14 }, (_, i) => permissionStatement('selectTableQuoted', { cat: 'walk_cat', sch: 'walk_schema', table: `table_${String(i + 1).padStart(2, '0')}`, sp: 'walk-principal@example.com' }));
export const EXPECTED_CLIPBOARD = STATEMENTS.map((s) => `${s};`).join('\n');
const BODY = { detail: 'Permission required', permissions: [{ statements: STATEMENTS, principal: 'walk-principal@example.com', why: 'The walk asks for 14 grants to fill the statement box.' }] };

export const spec = {
  id: 'REQ-1123_perm', title: 'Permission dialog: Copy puts the statements on the clipboard, the statement box scrolls', needs: [],
  expectedBad: [],
  route: () => '/#/start',
  async prepare(page) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    // The first GET the page makes may be a probe that shows no dialog (apiClient raise:false), so the first request of every distinct path is refused once.
    const refused = new Set();
    spec.expectedBad.length = 0;
    await page.route('**/api/**', async (route) => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      if (req.method() === 'GET' && !refused.has(path) && !/\/api\/(health|version|config|me)\b/.test(path)) {
        refused.add(path);
        spec.expectedBad.push(`403 GET ${path}`);
        return route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify(BODY) });
      }
      return route.continue();
    });
  },
  async steps(page) {
    // The start page treats its refused reads as an empty list; opening the start wizard makes further reads, each refused once with the grants.
    const opened = await page.waitForSelector('[data-permission-dialog]', { timeout: 6000 }).then(() => true, () => false);
    if (!opened) {
      await page.getByRole('button', { name: /Start New Discovery/ }).first().click({ timeout: 10000 }).catch(() => {});
      await page.waitForSelector('[data-permission-dialog]', { timeout: 30000 }).catch(() => {});
    }
    const adv = page.locator('[data-permission-advanced] > summary');
    if (await adv.count()) { const open = await page.locator('[data-permission-advanced]').evaluate((e) => e.open); if (!open) await adv.click(); }
    await page.locator('[data-permission-statements]').first().waitFor({ state: 'visible', timeout: 10000 }).catch(() => {});
    await page.getByRole('button', { name: /^Copy$/ }).click({ timeout: 10000 });
    await page.waitForTimeout(500);
  },
  async expect(page) {
    const c = checks();
    if (!(await c.visible(page.locator('[data-permission-dialog]'), 'Permission Required dialog not shown', 5000))) return c.failures;
    const box = await page.locator('[data-permission-box]').first().evaluate((e) => {
      const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
      const before = e.scrollTop; e.scrollTop = e.scrollHeight; const moved = e.scrollTop > before; e.scrollTop = 0;
      return { overflowY: cs.overflowY, scrollHeight: e.scrollHeight, clientHeight: e.clientHeight, moved, bottom: r.bottom, vh: window.innerHeight };
    }).catch(() => null);
    c.ok(!!box, 'statement box [data-permission-box] missing');
    if (box) {
      c.ok(/auto|scroll/.test(box.overflowY), `statement box overflow-y is ${box.overflowY}`);
      c.ok(box.scrollHeight > box.clientHeight, `statement box does not overflow (scrollHeight ${box.scrollHeight} <= clientHeight ${box.clientHeight}): not enough statements to prove scrolling`);
      c.ok(box.moved, 'statement box did not scroll');
      c.ok(box.bottom <= box.vh, `statement box bottom ${box.bottom} is below the viewport ${box.vh}`);
    }
    const copyBtn = page.getByRole('button', { name: /^Copied$|^Copy$/ }).first();
    c.ok(await copyBtn.isVisible().catch(() => false), 'Copy button not visible (box pushed it off screen?)');
    c.ok(/^Copied$/.test((await copyBtn.innerText().catch(() => '')).trim()), 'Copy button did not turn to Copied');
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
    c.ok(clip === EXPECTED_CLIPBOARD, `clipboard text differs: got ${JSON.stringify(String(clip).slice(0, 200))}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
