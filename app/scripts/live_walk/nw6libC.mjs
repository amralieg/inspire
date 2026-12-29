import { a, APP, checks, blocked, verdict, trim, appGet } from './batchlib.mjs';
import { withBearer } from './walklib.mjs';

const flat = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
const textOf = async (loc) => flat(await loc.first().innerText().catch(() => ''));
const lines = (miss, c, good) => (c.failures.length ? verdict(c, good) : miss.length ? blocked(`needs ${miss.join('; ')}`) : verdict(c, good));

export async function checkLoadGroups(d, page) {
  const c = checks(); const box = d.locator('[data-load-groups]');
  if (!(await box.count())) return blocked('no [data-load-groups] control on the Data groups step');
  const btn = box.locator('button').first();
  if (await btn.isDisabled()) {
    const why = await textOf(box.locator('[data-load-groups-why]'));
    c.ok(why.length > 0, 'Load groups is disabled and no reason ([data-load-groups-why]) is shown');
    return verdict(c, `Load groups disabled with the reason "${trim(why, 100)}"`);
  }
  await btn.click(); await page.waitForTimeout(1500);
  const n = await box.locator('[data-load-group]').count();
  c.ok(n > 0, `Load groups enabled and clicked, but no group is listed (${trim(await textOf(box.locator('[data-load-groups-none]')), 100) || 'no explanation shown'})`);
  return verdict(c, `Load groups listed ${n} groups`);
}

const summaryOf = (page) => textOf(page.locator('[data-scope-summary]'));
async function pickFirst(page, at, enabledOnly = false) {
  const btn = page.locator('[data-picker-list]').nth(at).locator(enabledOnly ? 'button[title]:not([disabled])' : 'button[title]').first();
  await btn.waitFor({ timeout: 20000 }).catch(() => {});
  if (!(await btn.count())) return '';
  const name = await btn.getAttribute('title'); await btn.click(); await page.waitForTimeout(1500); return name;
}

export async function checkWholeSchemaPick(page) {
  const c = checks();
  if (!(await page.locator('[data-picker-list]').count())) await page.locator('button', { hasText: 'Browse catalogs' }).first().click().catch(() => {});
  const catalog = await pickFirst(page, 0); if (!catalog) return blocked('the Launch picker lists no catalog');
  const schema = await pickFirst(page, 1); if (!schema) return blocked(`catalog ${catalog} lists no schema`);
  const whole = await summaryOf(page); c.ok(whole === '1 schema', `whole schema ${schema} picked: summary is "${whole}", expected "1 schema"`);
  c.ok(!/whole catalog/i.test(flat(await page.locator('body').innerText())), 'the text "whole catalog" is shown with a schema picked');
  await pickFirst(page, 1);
  const off = await summaryOf(page);
  c.ok(!/schema|table/i.test(off), `schema ${schema} toggled off but the summary still says "${off}"`);
  c.ok((await page.locator(`button[aria-label="Remove ${schema}"]`).count()) === 0, `schema ${schema} toggled off but its Remove chip is still shown`);
  await pickFirst(page, 0);
  c.ok((await page.locator('[data-scope-empty]').count()) === 1 && !(await summaryOf(page)), 'catalog toggled off but the Selected Metadata basket is not empty');
  await pickFirst(page, 0); await pickFirst(page, 1);
  const table = await pickFirst(page, 2, true); if (!table) return blocked(`schema ${schema} lists no table the App can pick`);
  const one = await summaryOf(page); c.ok(one === '1 table', `base table ${table} picked: summary is "${one}", expected "1 table"`);
  c.ok(!/whole catalog/i.test(flat(await page.locator('body').innerText())), 'the text "whole catalog" is shown with a base table picked');
  return verdict(c, `whole schema counted "1 schema", empty after toggle off, base table counted "1 table", no whole-catalog text`);
}

export async function checkWorkScreen(page) {
  const c = checks(); const miss = [];
  const reopen = page.locator('[data-row-reopen]');
  if (await reopen.count()) c.ok((await textOf(reopen)) === 'Reopen', `closed row action reads "${await textOf(reopen)}", expected "Reopen"`); else miss.push('a closed row with a Reopen button ([data-row-reopen])');
  const clear = page.locator('[data-row-unassign]');
  if (await clear.count()) c.ok((await textOf(clear)) === 'Unassign', `per-row owner clear reads "${await textOf(clear)}", expected "Unassign"`); else miss.push('an open row with an owner ([data-row-unassign])');
  const pub = await textOf(page.locator('.fresh-pt'));
  c.ok(/App published/.test(pub), `the freshness line is "${trim(pub, 100)}", expected an "App published" time`);
  const queue = page.locator('[data-clear-queue]');
  if (await queue.count()) c.ok((await textOf(queue)) === 'Clear my queue', `queue button reads "${await textOf(queue)}", expected "Clear my queue"`); else miss.push('a person with queued rows ([data-clear-queue])');
  const all = page.locator('[data-act-all]');
  if (await all.count()) { await all.first().click(); await page.waitForTimeout(800); c.ok((await textOf(page.locator('[data-bulk="done"]'))) === 'Mark all as done', `bulk button reads "${await textOf(page.locator('[data-bulk="done"]'))}", expected "Mark all as done"`); } else miss.push('open rows to select ([data-act-all])');
  const cell = page.locator('tr:has([data-row-reopen]) .cell-t, tr:has([data-row-unassign]) .cell-t').first();
  if (await cell.count()) {
    await cell.click(); const drawer = page.locator('dialog.drawer[open]').first(); await drawer.waitFor({ timeout: 8000 }).catch(() => {});
    c.ok((await drawer.count()) > 0 && (await textOf(drawer.locator('h2'))).length > 0, 'clicking the row opened no drawer with a title');
  } else miss.push('a row to open ([data-row-reopen] or [data-row-unassign] row)');
  return lines(miss, c, 'Reopen, Unassign, App published line, Clear my queue and Mark all as done are on the Work screen; the row drawer opens');
}

export async function secondUserPage(page, url, token) {
  const context = await page.context().browser().newContext();
  const host = new URL(url).host;
  await context.route('**/*', (route) => route.continue({ headers: withBearer(route.request().url(), host, route.request().headers(), token) }));
  return { context, page2: await context.newPage() };
}

export async function checkGrantPath(page2, url) {
  const c = checks();
  await page2.goto(url, { waitUntil: 'domcontentloaded', timeout: 90000 });
  let rows = 0, perm = 0;
  for (let i = 0; i < 30 && !rows && !perm; i++) { await page2.waitForTimeout(1000); rows = await page2.locator('[data-record], tbody tr').count(); perm = await page2.locator('[data-permission-dialog]').count(); }
  if (rows) return verdict(c, `the second user's App loads ${rows} rows`);
  c.ok(perm > 0, `the second user sees no rows and no grant path: "${trim(await textOf(page2.locator('main, body')), 120)}"`);
  if (perm) c.ok((await page2.locator('[data-request-access]').count()) > 0 || (await page2.locator('[data-permission-statements]').count()) > 0, 'the Permission Required dialog offers neither Request access nor the grant SQL');
  return verdict(c, 'the second user is shown the Permission Required dialog with a grant path');
}

export const NO_USER2 = 'a second user token without table grants (--user2-token <bearer token>); not falling back to the walk user';

export async function checkLabelBox(page) {
  const c = checks();
  if (!(await page.locator('[data-use-case-label-text]').count())) {
    await page.locator('[data-launch-advanced-toggle]').first().click().catch(() => {});
    await page.locator('[data-testid="launch-use-case-label"] > button').first().click({ timeout: 15000 }).catch(() => {});
  }
  const box = page.locator('[data-use-case-label-text]').first();
  if (!(await box.count())) return blocked('the Use case label box is not reachable (Advanced Settings, Name the use cases for)');
  if (await box.isDisabled()) return verdict(c, 'the label box is disabled with no row filter');
  await box.fill('Region'); await page.waitForTimeout(500);
  const summary = await textOf(page.locator('[data-label-summary]'));
  c.ok(summary === 'Region', `label typed with no row filter, but the label summary reads "${summary}"`);
  return verdict(c, 'with no row filter the label box stays enabled and keeps the typed label');
}

export async function runLog(sid) {
  const d = (await appGet(APP, '/api/defaults')).json || {};
  if (!d.inspireDatabase || !d.warehouseId) return { why: '/api/defaults gave no inspireDatabase and warehouseId' };
  const r = await appGet(APP, `/api/inspire/log?inspire_database=${encodeURIComponent(d.inspireDatabase)}&warehouse_id=${encodeURIComponent(d.warehouseId)}&session_id=${encodeURIComponent(sid)}`);
  return r.status === 200 && r.json?.found ? { text: r.json.text } : { why: `run log not readable (HTTP ${r.status}, found=${r.json?.found})` };
}

export const NO_LABEL_RUN = 'a run id (--label-session) of a Discover run launched with a Data Filter Label';

export const firedOf = (log) => {
  const m = /\[DATA-FILTER-LABEL FIRED\] (\d+) of (\d+) names carried the label "([^"]*)" when generated; after the fix (\d+) of \d+ carry it: ([^\n]*)/.exec(log);
  return m ? { carried: +m[1], affected: +m[2], label: m[3], after: +m[4], reasked: +((/(\d+) asked again/.exec(m[5]) || [])[1] || 0) } : null;
};
export const nameLengthOf = (log) => {
  const m = /\[NAME-LENGTH\] (\d+) names over (\d+) words: re-asked (\d+), could not rename (\d+)/.exec(log);
  return m ? { long: +m[1], reasked: +m[3], stuck: +m[4] } : null;
};

export function checkLabelRun(log) {
  const c = checks(); const fired = firedOf(log), len = nameLengthOf(log);
  c.ok(!!fired, 'no [DATA-FILTER-LABEL FIRED] line in the run log (the Data Filter Label step did not run)');
  c.ok(!!len, 'no [NAME-LENGTH] line in the run log');
  if (!fired || !len) return verdict(c, '');
  if (!fired.reasked && !len.reasked) return blocked(`the run triggered no name re-ask (0 asked again, 0 re-asked of ${len.long} long names); needs ${NO_LABEL_RUN} whose names missed the label`);
  if (fired.reasked) c.ok(fired.after > fired.carried, `${fired.reasked} names were asked again but ${fired.after} carry the label "${fired.label}" after, ${fired.carried} before: no name changed`);
  c.ok(len.reasked <= len.long, `NAME-LENGTH says ${len.reasked} re-asked of ${len.long} long names`);
  return verdict(c, `FIRED: ${fired.carried} -> ${fired.after} names carry "${fired.label}" (${fired.reasked} asked again); NAME-LENGTH: ${len.reasked} of ${len.long} re-asked`);
}

export async function openAccessWait(page, sid, { UC_SELECT, rowOfUc }) {
  await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  const first = page.getByRole('checkbox', { name: UC_SELECT }).first(); await first.waitFor({ timeout: 60000 });
  const title = ((await first.getAttribute('aria-label')) || '').replace(/^Select /, '');
  await page.getByRole('checkbox', { name: `Select ${title}`, exact: true }).check().catch(() => {});
  await rowOfUc(page, title).getByRole('button', { name: /Build MVP/ }).first().click({ timeout: 20000 });
  const d = page.locator('[role=dialog]').first(); await d.waitFor({ timeout: 30000 });
  for (let i = 0; i < 8 && !(await d.locator('[data-access-progress]').count()); i++) {
    const next = d.locator('button', { hasText: 'Next' }).first(); if (!(await next.count())) break;
    for (let j = 0; j < 60 && (await next.isDisabled()); j++) await page.waitForTimeout(2000);
    await next.click().catch(() => {}); await page.waitForTimeout(1000);
  }
  return d;
}

export async function checkAccessWait(d, page, { max = 120 } = {}) {
  const c = checks(); const seen = []; const build = d.locator('button', { hasText: 'Build it Now' }).first();
  let built = false;
  for (let i = 0; i < max && !built; i++) {
    const p = d.locator('[data-access-progress]').first();
    if ((await p.count()) && (await p.getAttribute('aria-hidden')) !== 'true') seen.push(flat(await p.innerText()));
    built = (await build.count()) > 0 && (await build.isVisible()) && !(await build.isDisabled());
    if (!built) await page.waitForTimeout(1000);
  }
  c.ok(built, 'no enabled "All Good, Build it Now" button after the access checks');
  if (!seen.length) return built ? blocked('the access checks ended before the wait line could be sampled') : verdict(c, '');
  c.ok(/source tables/.test(seen[0]) && /where results go/.test(seen[0]) && /App's access/.test(seen[0]), `the wait line does not name the access checks: "${trim(seen[0], 120)}"`);
  const secs = [...new Set(seen.map((t) => (/(\d+) s so far/.exec(t) || [])[1]))];
  c.ok(!secs.includes(undefined), `the wait line shows no seconds: "${trim(seen[0], 120)}"`);
  if (secs.length < 2 && seen.length >= 3) c.ok(false, `the wait line is stuck at "${secs[0]} s" over ${seen.length} samples`);
  if (secs.length < 2 && seen.length < 3 && !c.failures.length) return blocked('the access checks ended within 3 s, so the seconds count could not be observed');
  return verdict(c, `wait line "${trim(seen[0], 90)}" counted ${secs.join(', ')} s; Build button shown`);
}

export async function checkRecordLink(page) {
  const c = checks(); const card = page.locator('[data-ticket]').first();
  if (!(await card.count())) return blocked('no [data-ticket] record card on the Agent page (an agent answer listing records must be on screen)');
  const key = await card.getAttribute('data-ticket');
  await card.locator('.agp-link').first().click(); await page.waitForTimeout(2500);
  const hash = decodeURIComponent(new URL(page.url()).hash);
  c.ok(!!key && hash.includes(key), `the link did not route to its own record "${key}": ${trim(hash, 100)}`);
  const drawer = page.locator('dialog.drawer[open]').first();
  if (!(await drawer.count())) { c.ok(false, 'no record panel (dialog.drawer) opened'); return verdict(c, ''); }
  const title = await textOf(drawer.locator('h2'));
  c.ok(title.length > 0 && !/undefined/.test(title), `the record panel title is "${title}"`);
  c.ok(flat(await drawer.innerText()).replace(title, '').length > 0, 'the record panel shows no details beside its title');
  return verdict(c, `record panel opened for ${key} titled "${trim(title, 60)}" with details`);
}
