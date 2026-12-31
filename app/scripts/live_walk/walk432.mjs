// REQ-432: the use case card shows its value as <verb> / <number> (estimated) / Per year, and an uncalculated card offers Calculate,
// which opens the Value at stake questions. Usage: --assets "index-X.js,index-Y.css" (the build's landing assets) [--session <run id>].
// Without --session the walk takes the first run of the App that has use cases; a fresh App with no run fails the row with that reason.
import { checks, main } from './rowwalk.mjs';
import { APP } from './walklib.mjs';
import { storedNameOfUseCase } from '../../frontend/src/lib/useCaseFields.js';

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

export const useCaseList = (body) => (Array.isArray(body) ? body : body?.usecases || body?.use_cases || []);
export const SESSION_PROBE_CAP = 10;
export function finishedSessions(body, cap = SESSION_PROBE_CAP) {
  const list = Array.isArray(body) ? body : (body?.sessions || []);
  return list.filter((x) => (x.session_id || x.id) && String(x.processing_status || '').toLowerCase() === 'done').map((x) => String(x.session_id || x.id)).slice(0, cap);
}

export async function firstSessionWith(sids, has) {
  for (const sid of sids) if (await has(sid)) return sid;
  return '';
}

export async function findSession(a, needs = null) {
  if (a.session) return String(a.session);
  const d = (await get('/api/defaults')).body || {};
  if (!d.inspireDatabase || !d.warehouseId) return '';
  const q = `inspire_database=${encodeURIComponent(d.inspireDatabase)}&warehouse_id=${encodeURIComponent(d.warehouseId)}`;
  const has = async (sid) => useCaseList((await get(`/api/inspire/usecases?${q}&session_id=${encodeURIComponent(sid)}`)).body).length > 0 && (!needs || await needs(q, sid));
  return firstSessionWith(finishedSessions((await get(`/api/inspire/sessions?${q}`)).body), has);
}

export function firstUseCase(list) {
  const x = (list || []).find((u) => u.id || u.use_case_id);
  return x ? { id: String(x.id || x.use_case_id), title: storedNameOfUseCase(x) || '' } : { id: '', title: '' };
}

export async function findUseCase(a) {
  const sid = await findSession(a);
  const d = (await get('/api/defaults')).body || {};
  if (!sid || !d.inspireDatabase || !d.warehouseId) return { id: '', title: '' };
  const q = `inspire_database=${encodeURIComponent(d.inspireDatabase)}&warehouse_id=${encodeURIComponent(d.warehouseId)}&session_id=${encodeURIComponent(sid)}`;
  const got = firstUseCase(useCaseList((await get(`/api/inspire/usecases?${q}`)).body));
  return { ...got, id: a['uc-id'] || got.id, title: a['uc-title'] || got.title, session: sid };
}

export const spec = {
  id: 'REQ-432', title: 'Card value line (verb / number (estimated) / Per year) and Calculate dialog', needs: ['assets'],
  route: () => '/',
  async steps(page, a) {
    const sid = await findSession(a);
    a._sid = sid; a.dialogAsked = false;
    if (!sid) return;
    await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-value-box]').first().waitFor({ timeout: 90000 }).catch(() => {});
    // A card without a value offers Calculate; a valued card offers Edit value, which opens the same Value at stake dialog.
    a.fromCalculate = (await page.locator('[data-value-calculate]').count()) > 0;
    const opener = a.fromCalculate ? page.locator('[data-value-calculate]').first() : page.locator('[data-value-edit]').first();
    a.lineBefore = (await page.locator('[data-value-yearly]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    await opener.click();
    if (!a.fromCalculate) await page.getByRole('button', { name: /^Recalculate$/ }).first().click();
    const title = page.locator('#calculate-value-title');
    await title.waitFor({ timeout: 20000 });
    await page.getByText(/Which records should we count/i).first().waitFor({ timeout: 30000 }).catch(() => {});
    a.dialogAsked = /Value at stake/i.test(await title.innerText()) && (await page.getByText(/Which records should we count/i).count()) > 0;
    await page.waitForTimeout(1500);
    const vp = page.viewportSize();
    await page.screenshot({ path: `${a.out}/shots/REQ-432_dialog_${vp.width}x${vp.height}.png` });
    await page.keyboard.press('Escape');
    await page.waitForTimeout(1500);
    if (await title.count()) await page.getByRole('button', { name: /close/i }).first().click().catch(() => {});
    await page.waitForTimeout(1500);
  },
  async expect(page, a) {
    const c = checks();
    const want = String(a.assets).split(',').map((s) => s.trim()).filter(Boolean).sort();
    const got = await servedAssets();
    c.ok(got.length > 0 && JSON.stringify(got) === JSON.stringify(want), `served assets ${JSON.stringify(got)} differ from the build ${JSON.stringify(want)}`);
    if (!a._sid) { c.failures.push('the App has no run with use cases, so no card can be walked (start a discovery run first)'); return c.failures; }
    // The dialog part ran in steps (a.dialog); the value line is read after Calculate now saved an estimate.
    c.ok(a.dialogAsked === true, 'Calculate did not open a dialog that asks the Value at stake questions');
    const valued = page.locator('[data-value-yearly]');
    if (await valued.count()) {
      const box = valued.first();
      c.ok((await box.locator('[data-value-verb]').innerText()).trim().length > 0, 'card value line has no verb');
      c.ok(/\d/.test(await box.locator('[data-value-amount]').innerText()), 'card value line has no number');
      c.ok(/estimate|reviewed calculation/i.test(await box.locator('[data-value-qualifier]').innerText() + await box.innerText() + (await box.getAttribute('title') || '')), 'card value line does not say estimated');
      c.ok(/per year/i.test(await box.locator('[data-value-period]').innerText()), 'card value line has no Per year');
      a.lineText = (await box.innerText()).replace(/\s+/g, ' ');
      console.log('VALUE LINE', a.lineText);
    } else c.failures.push('no card shows a value line (data-value-yearly) after Calculate now');
    return c.failures;
  },
};
main(spec, import.meta.url);
