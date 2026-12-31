import { a, APP, settle, appGet, words } from './batchlib.mjs';
import { TABLES } from './nw7lib.mjs';

const enc = encodeURIComponent;
const norm = (s) => String(s ?? '').replace(/`/g, '').trim().toLowerCase();
const csv = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);
export const TX_TABLES = csv(a['tx-tables']);

export const pickerLabel = (page) => page.evaluate(() => {
  const e = document.querySelector('[data-launch-profile]'); if (!e) return null;
  const on = e.tagName === 'SELECT' ? e.selectedOptions[0] : e.querySelector('[role=radio][aria-checked=true]');
  return on ? on.textContent.replace(/\s+/g, ' ').trim() : '';
});
export async function pickProfile(page, name) {
  const sel = page.locator('select[data-launch-profile]');
  if (await sel.count()) {
    const v = await sel.evaluate((s, n) => [...s.options].find((o) => o.value && o.textContent.trim().startsWith(n))?.value ?? null, name);
    if (v === null) return false;
    await sel.selectOption(v);
  } else {
    const card = page.locator('[data-launch-profile] [role=radio]').filter({ hasText: name }).first();
    if (!(await card.count())) return false;
    await card.click();
  }
  await settle(page, 1500); return true;
}
export async function openStartWizard(page) {
  await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 2500);
  if (!(await page.locator('[data-launch-profile]').count())) { await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2500); }
  await page.locator('[data-launch-profile]').first().waitFor({ timeout: 20000 }).catch(() => {});
}

const nextBtn = (enabledOnly) => () => [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Next' && (!enabledOnly || !b.disabled));
export const nextEnabled = async (page, timeout = 90000) => {
  if (!(await page.waitForFunction(nextBtn(false), null, { timeout: Math.min(timeout, 3000) }).then(() => true, () => false))) return false;
  return page.waitForFunction(nextBtn(true), null, { timeout }).then(() => true, () => false);
};
export async function toSaveStep(page) {
  for (let i = 0; i < 12 && !(await page.locator('[data-value-accept]').count()); i++) {
    if (!(await nextEnabled(page))) break;
    await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 2000);
  }
  return (await page.locator('[data-value-accept]').count()) > 0;
}
export async function saveStepFit(c, page, vp) {
  const m = await page.evaluate(() => {
    const dlg = document.querySelector('[role=dialog], dialog[open]'); const body = dlg?.querySelector('[data-wizard-body]'); const pg = dlg?.querySelector('[data-wizard-page]');
    const inView = (el) => { const r = el?.getBoundingClientRect(); return Boolean(r && r.top >= 0 && r.bottom <= window.innerHeight); };
    const save = [...(dlg?.querySelectorAll('button') || [])].find((b) => b.textContent.trim() === 'Accept and save');
    return { found: Boolean(body && pg), scroll: body?.scrollHeight, client: body?.clientHeight, tick: inView(dlg?.querySelector('input[data-value-accept]')), save: inView(save),
      docY: document.documentElement.scrollHeight - window.innerHeight, docX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      questions: pg?.querySelectorAll('[data-step-question]').length, explainers: pg?.querySelectorAll('[data-step-explainer]').length, open: dlg?.querySelectorAll('details[open]').length };
  });
  c.ok(m.found, 'the Save step body is in the value dialog'); if (!m.found) return;
  c.ok(m.scroll <= m.client + 1, `Save step body does not scroll at ${vp} (${m.scroll} > ${m.client})`);
  c.ok(m.tick, `the accept tick is in view at ${vp}`); c.ok(m.save, `Accept and save is in view at ${vp}`);
  c.ok(m.docY <= 0 && m.docX <= 0, `no page overflow at ${vp} (${m.docY}px down, ${m.docX}px sideways)`);
  c.ok(m.questions === 1 && m.explainers === 1, `one question and one explainer line on the Save step (${m.questions}, ${m.explainers})`);
  c.ok(m.open === 0, `no expanded extra block on the Save step (${m.open} open)`);
}

export const queryOf = async (sid) => { const d = (await appGet(APP, '/api/defaults')).json || {}; return `inspire_database=${enc(d.inspireDatabase || '')}&warehouse_id=${enc(d.warehouseId || '')}&session_id=${enc(sid)}`; };
const listOf = (v) => (Array.isArray(v) ? v : Object.values(v || {}).flatMap((x) => (Array.isArray(x) ? x : [])));
export async function coverageOf(sid) {
  const r = (await appGet(APP, `/api/inspire/results?${await queryOf(sid)}`)).json?.results; if (!r) return null;
  const used = new Set(listOf(r.use_cases).flatMap((u) => String(u['Tables Involved'] ?? u.tables_involved ?? '').split(/[,;\n]+/).map(norm)).filter(Boolean));
  const cov = r.table_coverage || {};
  const reasons = Object.fromEntries(Object.entries({ ...(cov.reasons || {}), ...(cov.reference_reasons || {}) }).map(([k, v]) => [norm(k), String(v ?? '').trim()]));
  return { used, reasons };
}
export function judgeCoverage(c, cov, tables) {
  const names = tables.map(norm);
  const missed = names.filter((t) => !cov.used.has(t) && !cov.reasons[t]);
  c.ok(!missed.length, `every table is used by a use case or has a stated reason; missed: ${missed.join(', ') || 'none'}`);
  const empty = names.filter((t) => !cov.used.has(t) && cov.reasons[t] !== undefined && !cov.reasons[t]);
  c.ok(!empty.length, `each unused table states a reason; empty: ${empty.join(', ') || 'none'}`);
  return names.filter((t) => !cov.used.has(t) && cov.reasons[t]);
}
export const coverageOnPage = (page) => page.locator('[data-table-coverage] li').evaluateAll((l) => l.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));

export async function setElection(page, mode) {
  const adv = page.locator('[data-wiz-advanced]'); if (!(await adv.count())) return 'no More settings block on the wizard review step';
  if (!(await adv.evaluate((d) => d.open))) await adv.locator('summary').click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click().catch(() => {});
  const more = page.locator('[data-wiz-more-settings]');
  if ((await more.count()) && (await more.getAttribute('aria-expanded')) === 'false') await more.click();
  const sel = page.locator('select:has(option[value="All Tables"])').first();
  if (!(await sel.count())) return 'no Table Election control on the wizard review step';
  await sel.selectOption(mode); await settle(page, 500);
  const got = await sel.inputValue(); return got === mode ? '' : `Table Election stayed "${got}"`;
}
export async function sessionMode(sid) { const j = (await appGet(APP, `/api/inspire/session?${await queryOf(sid)}`)).json || {}; return (j.widget_values || j.session?.widget_values || {}).table_election_mode || ''; }
export async function labellingSeen(sid) { return Number((await appGet(APP, `/api/inspire/labels/progress?session_id=${enc(sid)}`)).json?.total) || 0; }

export async function setCurrency(page, code) {
  const box = page.locator('#run-currency'); if (!(await box.count())) return 'no currency control on the run wizard';
  await box.click(); await box.fill(code);
  const opt = page.locator(`#run-currency-listbox-${code}`); if (!(await opt.count())) return `currency ${code} is not offered`;
  await opt.click(); await settle(page, 500); return '';
}
export const currencyShown = (page) => page.locator('#run-currency').inputValue().catch(() => '');
export async function reviewAt(page, sid) { await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await page.locator('[data-run-box]').first().waitFor({ timeout: 60000 }).catch(() => {}); await settle(page, 1500); }
export const figureTexts = (page) => page.locator('[data-value-yearly], [data-run-value]').evaluateAll((l) => l.map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /\d/.test(t)));

export async function toMeasure(page) {
  for (let i = 0; i < 8 && !(await page.locator('[data-mvp-value]').count()); i++) {
    const go = page.locator('[data-step-go=summary]');
    if (await go.count()) await go.first().click();
    else { if (!(await nextEnabled(page, 20000))) break; await page.getByRole('button', { name: 'Next', exact: true }).click(); }
    await settle(page, 2500);
  }
  return (await page.locator('[data-mvp-value]').count()) > 0;
}
export async function savedVersions(sid, uc) {
  const j = (await appGet(APP, `/api/inspire/value/answers/history?${await queryOf(sid)}&use_case_id=${enc(uc)}`)).json;
  return Array.isArray(j?.history) ? j.history.length : -1;
}

export async function factorPages(page) {
  const asks = new Set(); let factors = [];
  for (let i = 0; i < 12 && !factors.length; i++) {
    const got = await page.evaluate(() => ({
      asks: [...document.querySelectorAll('[data-ask] p')].map((e) => e.textContent.trim()).filter(Boolean),
      factors: [...document.querySelectorAll('[data-wizard-page=factors] [data-factor]')].map((e) => ({ label: e.getAttribute('aria-label') || '', question: e.querySelector('[data-choice-question]')?.textContent.trim() || '', bar: Boolean(e.querySelector('[data-factor-bar]')), slider: Boolean(e.querySelector('input[type=range]')) })),
    }));
    got.asks.forEach((t) => asks.add(norm(t))); factors = got.factors;
    if (!factors.length) { if (!(await nextEnabled(page, 60000))) break; await page.getByRole('button', { name: 'Next', exact: true }).click(); await settle(page, 2000); }
  }
  return { asks, factors };
}

export const storyOf = (page) => page.evaluate(() => {
  const st = document.querySelector('dialog.drawer [data-story]'); if (!st) return null;
  const ps = [...st.querySelectorAll(':scope > p')];
  return { lead: st.querySelector('.st-lead')?.textContent.trim() || '', plain: ps.filter((p) => !p.className).map((p) => p.textContent.trim()).filter(Boolean), act: st.querySelector('.st-do')?.textContent.trim() || '' };
});
export async function tierCounts(page) {
  const size = page.locator('select[aria-label="Rows per page"]'); if (await size.count()) { await size.selectOption('100').catch(() => {}); await settle(page, 1500); }
  const n = { rows: 0, act: 0, review: 0 };
  for (let i = 0; i < 60; i++) {
    const got = await page.evaluate(() => ({ rows: document.querySelectorAll('tbody tr').length, act: document.querySelectorAll('tbody span.tier--act-now').length, review: document.querySelectorAll('tbody span.tier--review').length }));
    n.rows += got.rows; n.act += got.act; n.review += got.review;
    const next = page.getByRole('button', { name: 'Next page' });
    if (!(await next.count()) || (await next.isDisabled())) break;
    await next.click(); await settle(page, 1200);
  }
  return n;
}
export { TABLES, words };
export async function judgeRules(c, sid, tables) {
  const mode = await sessionMode(sid); c.ok(mode === 'All Tables', `run ${sid} recorded Table Election "${mode}", not All Tables`);
  const cov = await coverageOf(sid); if (!cov) return `run ${sid} has no finished results`;
  judgeCoverage(c, cov, tables); c.ok((await labellingSeen(sid)) === 0, 'no App labelling pass (LLM) ran for the run'); return '';
}
export async function judgeEur(c, page, sid) {
  await reviewAt(page, sid); const f = await figureTexts(page); c.ok(f.length > 0, 'Review shows value figures and boxes');
  const off = f.filter((t) => !/€|EUR/.test(t) || /\$|USD/.test(t)); c.ok(!off.length, `every value figure shows EUR: off ${off.slice(0, 3).join(' | ') || 'none'}`); return f.length;
}
