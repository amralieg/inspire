import { APP, settle, trim, blocked, verdict, checks } from './batchlib.mjs';
import { expandSchema } from './walkpick.mjs';

const GRANT = /^GRANT\s+(.+?)\s+ON\s+(CATALOG|SCHEMA|TABLE|VOLUME|VIEW)\s+(.+?)\s+TO\s+(.+?);?$/i;
export const grantKey = (sql) => { const m = GRANT.exec(String(sql).replace(/\s+/g, ' ').trim()); return m ? { plan: `${m[1].toUpperCase()} ON ${m[2].toUpperCase()} ${m[3].replace(/`/g, '')}`, who: m[4].replace(/`/g, '') } : null; };
export const grantsOf = (texts) => (texts || []).map(grantKey).filter(Boolean);
export const pageGrants = (page, scope) => page.evaluate((sel) => [...document.querySelectorAll(sel)].flatMap((root) => [root, ...root.querySelectorAll('li, pre, code')]).map((e) => e.innerText || '').flatMap((t) => t.split('\n')).map((t) => t.trim()).filter((t) => /^GRANT /i.test(t)), scope);
export function grantPlanProblem(surfaces) {
  const have = surfaces.filter((s) => s.keys.length);
  const none = surfaces.filter((s) => !s.keys.length).map((s) => s.name);
  if (none.length) return { blocked: `no grant list on: ${none.join(', ')}` };
  const plans = have.map((s) => ({ name: s.name, plan: [...new Set(s.keys.map((k) => k.plan))].sort().join(' | ') }));
  const differ = plans.filter((p) => p.plan !== plans[0].plan);
  return differ.length ? { problem: `grant lists differ: ${plans.map((p) => `${p.name}=${trim(p.plan, 90)}`).join(' || ')}` } : { plan: plans[0].plan, who: have.map((s) => `${s.name}:${[...new Set(s.keys.map((k) => k.who))].join(',')}`).join(' ') };
}

export const pageJson = (page, path) => page.evaluate(async (p) => { const r = await fetch(p); let json = null; try { json = await r.json(); } catch { json = null; } return { status: r.status, json }; }, path);

export async function mvpNoticeVerdict(page, buildDialogText, mvpOpen) {
  const c = checks();
  const badge = page.locator('[data-mvp-badge]').first();
  c.ok((await badge.count()) === 1, 'the built App shows no MVP badge');
  const title = await badge.getAttribute('title').catch(() => '');
  c.ok(!!title && buildDialogText.includes(title), `badge title "${title}" is not the Build dialog title`);
  const ack = (await pageJson(page, './api/mvp/ack')).json?.acknowledged;
  c.ok(typeof ack === 'boolean', `GET api/mvp/ack gave no acknowledged flag (${ack})`);
  const first = page.locator('[data-mvp-notice]').first(); const shown = (await first.count()) > 0;
  c.ok(shown === (ack === false), `acknowledged=${ack} but the first-open notice is ${shown ? 'shown' : 'not shown'}`);
  if (shown) {
    const text = await first.innerText();
    c.ok(/not for production use/i.test(text), `in-App notice lacks the not-for-production text: ${trim(text, 100)}`);
    const go = first.locator('[data-mvp-continue]');
    c.ok(await go.isDisabled(), 'Continue is active before the box is ticked');
    await first.locator('[data-mvp-ack]').check(); c.ok(await go.isEnabled(), 'Continue stays disabled after the tick');
    await go.click(); await settle(page, 1500);
    c.ok((await pageJson(page, './api/mvp/ack')).json?.acknowledged === true, 'the acknowledgement was not recorded for this user');
    await mvpOpen(); c.ok((await page.locator('[data-mvp-notice]').count()) === 0, 'the notice is asked again after the user acknowledged');
  }
  return verdict(c, `MVP badge titled "${title}"; first-open notice ${shown ? 'asked once, then recorded' : 'not asked (already acknowledged)'}`);
}

export const profileOfSession = (sessions, sid) => { const s = (sessions || []).find((x) => String(x.session_id) === String(sid)); return s?.profile_id ? String(s.profile_id) : ''; };
export function profileCarried(before, after, source) {
  const profile = profileOfSession(before, source);
  if (!profile) return { blocked: `source session ${source} has no business profile link` };
  const known = new Set(before.map((s) => String(s.session_id)));
  const fresh = after.filter((s) => !known.has(String(s.session_id)));
  if (!fresh.length) return { problem: `Run again of session ${source} created no new session` };
  const wrong = fresh.filter((s) => String(s.profile_id || '') !== profile);
  return wrong.length ? { problem: `new session ${wrong[0].session_id} has profile "${wrong[0].profile_id || 'none'}", the source run has "${profile}"` } : { profile, sessions: fresh.map((s) => String(s.session_id)) };
}

export async function openDataManagement(page) {
  await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await settle(page, 2500);
  await page.locator('[data-launch-advanced-toggle]').click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('button', { name: /Focus on part of your data/ }).click({ timeout: 15000 }).catch(() => {});
  await page.getByRole('radio', { name: /Set filters by hand/ }).click({ timeout: 15000 }).catch(() => {});
  return (await page.locator('[data-data-management]').count()) > 0;
}
export const fullNameProblem = (rows) => {
  const cats = new Set(rows.map((r) => r.title.split('.')[0]));
  if (cats.size < 2) return { blocked: `tables of one catalog only (${[...cats].join(',') || 'none'}): no cross-catalog relation to read` };
  const short = rows.filter((r) => r.text !== r.title).map((r) => `${r.text} (is ${r.title})`);
  return short.length ? { problem: `labels not catalog.schema.table across catalogs: ${short.slice(0, 3).join('; ')}` } : { cats: cats.size, n: rows.length };
};
export const relationshipLabels = (page) => page.evaluate(() => [...document.querySelectorAll('[data-section="relationships"] [data-list] button[title]')].map((b) => ({ title: b.getAttribute('title') || '', text: (b.innerText || '').trim() })));

export async function openStartWizardData(page, table) {
  const [cat, sch] = table.split('.');
  await page.goto(`${APP}/#/home`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 3000);
  await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
  await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
  const next = page.getByRole('button', { name: 'Next', exact: true });
  await next.click(); await settle(page, 1500);
  await page.locator('[data-wiz-path=discover]').click(); await next.click();
  await page.locator('[data-wiz-step=data]').waitFor({ timeout: 20000 });
  await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 2000);
  await page.getByRole('button', { name: `Expand ${cat}`, exact: true }).click({ timeout: 120000 }); await settle(page, 2000);
  await expandSchema(page, sch).click({ timeout: 60000 }); await settle(page, 2000);
}
export async function tickAndRead(page, table) {
  const seen = []; page.on('response', (r) => { if (/\/api\/run\/check$/.test(new URL(r.url()).pathname) && r.status() === 403) seen.push(r.status()); });
  await page.route('**/api/run/check', (r) => r.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'Permission required', permissions: [{ principal: 'users', statements: [`GRANT SELECT ON TABLE ${table.split('.').map((x) => `\`${x}\``).join('.')} TO \`users\`;`] }] }) }));
  const cb = page.getByRole('checkbox', { name: table, exact: true }); await cb.waitFor({ timeout: 60000 }); await cb.check({ timeout: 5000 }).catch(async () => { await cb.evaluate((e) => e.click()); });
  await page.locator('[data-permission-dialog]').first().waitFor({ timeout: 30000 }).catch(() => {}); await settle(page, 2500);
  return seen;
}
export const refusedTable = (a) => String(a['refused-table'] || a.tables || '').split(',').filter(Boolean)[0] || '';
export const NO_REFUSED = 'no refused table: pass --refused-table <catalog.schema.table> (a table the walk identity can pick)';
export { blocked };
export const askLayout = (page) => page.evaluate(() => {
  const h1 = document.querySelector('.pg-h h1, .ph h1'); if (!h1) return null;
  const range = document.createRange(); range.selectNodeContents(h1);
  const tops = new Set([...range.getClientRects()].filter((r) => r.width > 0).map((r) => Math.round(r.top)));
  const side = document.querySelector('aside.genie.is-open:not(.genie--full)');
  return { width: Math.round(h1.getBoundingClientRect().width), lines: tops.size, left: Math.round(side ? side.getBoundingClientRect().left : window.innerWidth), side: !!side };
});
