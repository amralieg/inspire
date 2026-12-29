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

export async function wizardTo(page, a, target = 'data', { schemaOnly = false } = {}) {
  const settle = (ms) => page.waitForTimeout(ms);
  const next = async () => { const b = page.getByRole('button', { name: /^Next/ }).first(); for (let k = 0; k < 90 && (await b.isDisabled()); k++) await settle(1000); await b.click(); await settle(2500); };
  await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(3000);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(2000);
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
  for (let i = 0; i < 12 && !(await page.locator(`[data-wiz-step=${target}]`).count()); i++) await next();
  await page.locator(`[data-wiz-step=${target}]`).waitFor({ timeout: 120000 });
}

export async function openMvpWizard(page, a) {
  await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
  await openBuildMvp(page, a.uc);
  const d = page.locator('[role=dialog]'); await d.first().waitFor({ timeout: 30000 });
  return d.first();
}

export async function walkMvpPages(page, d) {
  const seen = { pages: [], permission: 0, verdict: [], text: '' };
  await eachPage(page, d, async (dd) => {
    seen.pages.push(await dd.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => '?'));
    seen.permission += await page.locator(PERMISSION_DIALOG).count();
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
    ask: (await row.getByRole('button', { name: /Request access/i }).count()) + (await row.locator('[data-request-access],[data-grid-ask]').count()) + (await page.locator('[data-request-access]').count()),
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

export function grantLogProblems(text, catalogs) {
  const out = [];
  const said = String(text).match(/read access \([^)]*\) on: ([^\n]+)/);
  for (const c of catalogs) {
    if (!said || !said[1].includes(c)) out.push(`install log does not list catalog ${c} in the read-access line`);
    const n = (String(text).match(new RegExp(`GRANT [^\\n]*ON CATALOG \`?${c}\`?`, 'gi')) || []).length;
    if (n > 3) out.push(`catalog ${c} granted ${n} times (once expected)`);
  }
  const m = String(text).match(/Catalog grants: ([\d,]+) of ([\d,]+) ran/);
  if (!m) out.push('install log has no "Catalog grants: N of M ran" line'); else if (m[1] !== m[2]) out.push(`only ${m[1]} of ${m[2]} catalog grants ran`);
  if (/Refused on \d+ catalog/.test(text)) out.push('install log reports a refused catalog grant');
  return out;
}

export const readInstallLog = (p) => readFileSync(p, 'utf8');

export const exportProblems = (responses, files) => [
  ...responses.filter((r) => r.status === 404).map((r) => `export answered 404: ${r.path}`),
  ...(files.length ? [] : ['no document downloaded']),
  ...files.filter((f) => !f.bytes).map((f) => `downloaded file is empty: ${f.name}`),
];
