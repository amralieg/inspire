// REQ-432: the use case card shows its value as <verb> / <number> (estimated) / Per year, and an uncalculated card offers Calculate,
// which opens the Value at stake questions. Usage: --assets "index-X.js,index-Y.css" (the build's landing assets) [--session <run id>].
// Without --session the walk takes the first run of the App that has use cases; a fresh App with no run fails the row with that reason.
import { checks, main } from './rowwalk.mjs';
import { APP } from './walklib.mjs';

const TOKEN = process.env.WALK_TOKEN || '';
const get = async (path) => {
  const r = await fetch(`${APP}${path}`, { headers: { Authorization: `Bearer ${TOKEN}` } });
  const text = await r.text();
  try { return { status: r.status, body: JSON.parse(text), text }; } catch { return { status: r.status, body: null, text }; }
};

export async function servedAssets() {
  const { text } = await get('/');
  return [...text.matchAll(/\/assets\/(index-[A-Za-z0-9_-]+\.(?:js|css))/g)].map((m) => m[1]).sort();
}

export async function findSession(a) {
  if (a.session) return String(a.session);
  const d = (await get('/api/defaults')).body || {};
  if (!d.inspireDatabase || !d.warehouseId) return '';
  const s = await get(`/api/inspire/sessions?inspire_database=${encodeURIComponent(d.inspireDatabase)}&warehouse_id=${encodeURIComponent(d.warehouseId)}`);
  const list = Array.isArray(s.body) ? s.body : (s.body?.sessions || []);
  const withUcs = list.find((x) => Number(x.use_case_count ?? x.useCaseCount ?? x.total_use_cases ?? x.usecases ?? 1) > 0 && (x.session_id || x.id));
  return withUcs ? String(withUcs.session_id || withUcs.id) : '';
}

export const spec = {
  id: 'REQ-432', title: 'Card value line (verb / number (estimated) / Per year) and Calculate dialog', needs: ['assets'],
  route: () => '/',
  async steps(page, a) {
    const sid = await findSession(a);
    a._sid = sid;
    if (!sid) return;
    await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-value-box]').first().waitFor({ timeout: 90000 }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks();
    const want = String(a.assets).split(',').map((s) => s.trim()).filter(Boolean).sort();
    const got = await servedAssets();
    c.ok(got.length > 0 && JSON.stringify(got) === JSON.stringify(want), `served assets ${JSON.stringify(got)} differ from the build ${JSON.stringify(want)}`);
    if (!a._sid) { c.failures.push('the App has no run with use cases, so no card can be walked (start a discovery run first)'); return c.failures; }
    const valued = page.locator('[data-value-yearly]');
    if (await valued.count()) {
      const box = valued.first();
      c.ok((await box.locator('[data-value-verb]').innerText()).trim().length > 0, 'card value line has no verb');
      c.ok(/\d/.test(await box.locator('[data-value-amount]').innerText()), 'card value line has no number');
      c.ok(/estimated/i.test(await box.locator('[data-value-qualifier]').innerText() + await box.innerText()), 'card value line does not say (estimated)');
      c.ok(/per year/i.test(await box.locator('[data-value-period]').innerText()), 'card value line has no Per year');
    } else c.failures.push('no card shows a value line (data-value-yearly)');
    const calc = page.locator('[data-value-calculate]');
    if (await calc.count()) {
      await calc.first().click();
      await c.visible(page.locator('[role=dialog]'), 'Calculate did not open the Value at stake dialog');
      c.ok(/value at stake|stake|question/i.test(await page.locator('[role=dialog]').first().innerText().catch(() => '')), 'the dialog does not ask the Value at stake questions');
    } else c.failures.push('no card offers a Calculate button (data-value-calculate)');
    return c.failures;
  },
};
main(spec, import.meta.url);
