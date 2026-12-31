import { readFileSync } from 'node:fs';
import { expandSchemaName, tickTables, UC_SELECT } from './walkpick.mjs';
import { openBuildMvp } from './buildMvp.mjs';
import { eachPage } from './walkValueDialog.mjs';

export const clean = (s) => String(s || '').replace(/\s+/g, ' ').trim();
export const PERMISSION_DIALOG = '[data-permission-dialog]';
export const csv = (s) => String(s || '').split(',').map((x) => x.trim()).filter(Boolean);

export async function probe(page, method, path, body) {
  return page.evaluate(async ([m, p, b]) => {
    const r = await fetch(p, { method: m, headers: b ? { 'Content-Type': 'application/json' } : {}, body: b ? JSON.stringify(b) : undefined });
    const text = await r.text(); let json = null; try { json = JSON.parse(text); } catch { json = null; }
    return { status: r.status, json, text: text.slice(0, 400) };
  }, [method, path, body]);
}

export function watchApi(page, pattern) {
  const seen = [];
  page.on('response', (r) => { const u = new URL(r.url()); if (pattern.test(u.pathname)) seen.push({ method: r.request().method(), path: u.pathname, status: r.status() }); });
  return seen;
}

async function includeLeftOut(page) {
  if (!(await page.locator('[data-wiz-step=tree]').count())) return;
  await page.getByText(/^Excluded \(\d+ /).waitFor({ timeout: 120000 }).catch(() => {});
  if (!(await page.getByText(/^Excluded \([1-9]/).count())) return;
  await page.getByRole('button', { name: 'Select all', exact: true }).nth(1).click();
  await page.getByRole('button', { name: 'Include selected', exact: true }).click();
  await page.waitForTimeout(1000);
}

export async function wizardTo(page, a, target = 'data', { schemaOnly = false } = {}) {
  const settle = (ms) => page.waitForTimeout(ms);
  const next = async () => { const b = page.getByRole('button', { name: /^Next/ }).first(); for (let k = 0; k < 90 && (await b.isDisabled()); k++) await settle(1000); await b.click(); await settle(2500); };
  await page.goto(`${new URL(page.url()).origin}/#/start`, { waitUntil: 'domcontentloaded' }); await settle(3000);
  await page.locator('[data-start-new]').first().click(); await settle(2000);
  await page.getByLabel('Business Name', { exact: true }).fill('NEWWALK');
  if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
  await next();
  if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
  await page.locator('[data-wiz-step=data]').waitFor({ timeout: 60000 });
  await page.locator('[data-wiz-kind=choose]').click(); await settle(3000);
  await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
  const tables = csv(a.tables);
  const cats = [...new Set(tables.map((t) => t.split('.')[0]).concat(a.catalog ? [a.catalog] : []))];
  for (const cat of cats) { const b = page.getByRole('button', { name: `Expand ${cat}`, exact: true }); await b.waitFor({ timeout: 120000 }); await b.click(); await settle(3000); }
  const schemas = [...new Set(tables.map((t) => t.split('.')[1]).concat(a.schema ? [a.schema] : []))];
  for (const s of schemas) { await page.getByRole('button', { name: expandSchemaName(s) }).first().click(); await settle(4000); }
  if (target === 'data' || schemaOnly) return;
  await tickTables(page, tables, a.unreadable);
  for (let i = 0; i < 12 && !(await page.locator(`[data-wiz-step=${target}]`).count()); i++) { await includeLeftOut(page); await next(); }
  await page.locator(`[data-wiz-step=${target}]`).waitFor({ timeout: 120000 });
}

export async function openMvpWizard(page, a) {
  await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
  await openBuildMvp(page, a.uc);
  const d = page.locator('[role=dialog]'); await d.first().waitFor({ timeout: 30000 });
  return d.first();
}

export async function walkMvpPages(page, d) {
  const seen = { pages: [], permission: 0, verdict: [], text: '', stmts: [] };
  await eachPage(page, d, async (dd) => {
    seen.pages.push(await dd.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => '?'));
    seen.permission += await page.locator(PERMISSION_DIALOG).count();
    seen.stmts.push(...(await page.locator('[data-permission-statements]').evaluateAll((l) => l.map((e) => e.textContent)).catch(() => [])).map(clean));
    seen.verdict.push(...await dd.locator('[data-access-verdict]').evaluateAll((l) => l.map((e) => e.getAttribute('data-access-verdict'))).catch(() => []));
    seen.text += ' ' + clean(await page.locator('body').innerText().catch(() => ''));
  });
  return seen;
}

export const gridRow = (page, t) => page.locator(`[data-grid-row="${t}"]`);

export async function unreadableFacts(page, table) {
  const row = gridRow(page, table);
  if (!(await row.count())) return { listed: false };
  const text = clean(await row.innerText());
  return {
    listed: true, text, state: await row.getAttribute('data-grid-state'),
    ticks: await row.getByRole('checkbox').count(),
    ask: (await row.getByRole('button', { name: /Request access/i }).count()) + (await row.locator('[data-request-access],[data-grid-ask]').count()),
  };
}

export function unreadableProblems(f, table, { needAsk = false, needState = false } = {}) {
  if (!f.listed) return [`the unreadable table ${table} is not listed (it must be marked, never hidden)`];
  const out = [];
  if (/Accessible/.test(f.text)) out.push(`row is labelled Accessible: ${f.text}`);
  if (f.ticks) out.push('row can be ticked');
  if (!/No access|cannot read|unreadable/i.test(f.text)) out.push(`row shows no unreadable state: ${f.text}`);
  if (needAsk && !f.ask) out.push(`no Request Access control for ${table}: ${f.text}`);
  if (needState && !['person', 'app'].includes(f.state || '')) out.push(`row state is "${f.state}", not person|app (unreadable)`);
  return out;
}

export function grantLogProblems(text, catalogs, own = '') {
  const out = [];
  const said = String(text).match(/read access \([^)]*\) on: ([^\n]+)/);
  for (const c of catalogs) if (!said || !said[1].includes(c)) out.push(`install log does not list catalog ${c} in the read-access line`);
  const lines = String(text).match(/Catalog grants: [\d,]+ of [\d,]+ ran/g) || [];
  if (lines.length !== 1) out.push(`install log has ${lines.length} "Catalog grants: N of M ran" lines (exactly one expected)`);
  else {
    const [ran, total] = lines[0].match(/[\d,]+/g).map((x) => Number(x.replace(/,/g, '')));
    const want = catalogs.length + (own && catalogs.includes(own) ? 1 : 0);
    if (ran !== total) out.push(`only ${ran} of ${total} catalog grants ran`);
    if (total !== want) out.push(`${total} catalog grants were issued, expected ${want} (${catalogs.length} catalogs, once each${want > catalogs.length ? ', plus the write grant on the App catalog' : ''})`);
  }
  if (/Refused on \d+ catalog/.test(text)) out.push('install log reports a refused catalog grant');
  return out;
}

const grantKey = (s) => clean(s).replace(/;$/, '').toUpperCase();
export function grantListProblems(stmts, missing, dialogs) {
  const want = new Set(missing.map(grantKey).filter(Boolean)); const out = [];
  const shown = stmts.flatMap((s) => s.split(/;\s*|\n/)).map(grantKey).filter(Boolean);
  if (want.size && !dialogs) out.push('no Permission Required dialog was shown although grants are missing');
  if (!want.size && dialogs) out.push('a Permission Required dialog was shown although no grant is missing');
  if (want.size && !shown.length) out.push('Permission Required dialog lists no statements');
  for (const g of shown) if (!want.has(g)) out.push(`dialog lists a grant that is not missing: ${g.slice(0, 100)}`);
  return out;
}

export const readInstallLog = (p) => readFileSync(p, 'utf8');

export const exportProblems = (responses, files) => [
  ...responses.filter((r) => r.status === 404).map((r) => `export answered 404: ${r.path}`),
  ...(files.length ? [] : ['no document downloaded']),
  ...files.filter((f) => !f.bytes).map((f) => `downloaded file is empty: ${f.name}`),
];
