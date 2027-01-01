import { a, APP, settle, trim, blocked, session, reviewPage, useCase, verdict as baseVerdict } from './batchlib.mjs';
import { tickTables, expansions, expandSchemaName, waitNextEnabled, VALUE_BTN } from './walkpick.mjs';
import { expandSchema } from './expandSchema.mjs';

export const verdict = (c, good) => { const v = baseVerdict(c, good); return v.ok ? v : { ok: false, evidence: c.failures.map((f) => `NOT MET: ${f}`).join('; ') }; };
export const TABLES = String(a.tables || '').split(',').filter(Boolean);
export const body = (page) => page.locator('body').innerText().then((t) => t.replace(/\s+/g, ' '));
export const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
export const needTables = () => (TABLES.length >= 2 ? '' : 'pass --tables cat.schema.t1,cat.schema.t2 (two tables the walk identity and the App can read)');
export const needArg = (name, why) => (a[name] ? '' : `pass --${name}: ${why}`);
export const fires = (page, re) => { const seen = []; page.on('response', (r) => { if (re.test(new URL(r.url()).pathname)) seen.push(`${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`); }); return seen; };

const STEP_ORDER = ['start', 'path', 'data', 'tree', 'links', 'filters', 'domains', 'review'];
const nextBtn = (page) => page.getByRole('button', { name: 'Next', exact: true });
async function advance(page) { const b = nextBtn(page); await waitNextEnabled(page, b, await page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => 'wizard')); await b.click(); await settle(page, 2500); }

export async function wizardTo(page, step) {
  const why = needTables(); if (why) return why;
  const [cat, sch] = TABLES[0].split('.');
  await page.goto(`${APP}/#/runs`, { waitUntil: 'domcontentloaded' }); await settle(page, 2500);
  await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
  await page.getByLabel('Business Name', { exact: true }).fill(a.business || 'Live walk');
  await page.locator('[data-wiz-step=start]').waitFor({ timeout: 30000 });
  if (step === 'start') return '';
  if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
  await advance(page);
  if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await advance(page); }
  await page.locator('[data-wiz-step=data]').waitFor({ timeout: 30000 });
  if (step === 'data') return '';
  await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
  await page.getByRole('button', { name: `Expand ${cat}`, exact: true }).click({ timeout: 120000 }); await settle(page, 3000);
  await expandSchema(page, cat, sch); await settle(page, 3000);
  for (const sc of expansions(TABLES).schemas.filter((x) => x !== `${cat}.${sch}`)) { const [c2, s2] = sc.split('.'); if (c2 !== cat) { await page.getByRole('button', { name: `Expand ${c2}`, exact: true }).click(); await settle(page, 3000); } await page.getByRole('button', { name: expandSchemaName(s2) }).first().click(); await settle(page, 3000); }
  await tickTables(page, TABLES, a.unreadable);
  for (const s of STEP_ORDER.slice(STEP_ORDER.indexOf('tree'))) {
    await advance(page); await page.locator(`[data-wiz-step=${s}]`).waitFor({ timeout: 60000 }).catch(() => {});
    if (s === step) return '';
  }
  return `wizard has no step ${step}`;
}

export async function openValue(page) {
  if (!(await reviewPage(page))) return { why: 'no --session (a finished Discover run)' };
  const btn = page.getByRole('button', { name: VALUE_BTN }).first();
  if (!(await btn.count())) return { why: 'no Calculate value / Edit value button on Review' };
  await btn.click(); await settle(page, 2500);
  const dialog = page.locator('dialog[open], [role="dialog"]').first();
  return (await dialog.count()) ? { dialog } : { why: 'the Value dialog did not open' };
}
export async function nextValueStep(page) { const n = page.getByRole('button', { name: 'Next', exact: true }); if (!(await n.count()) || (await n.isDisabled())) return false; await n.click(); await settle(page, 2500); return true; }

export const buildPage = async (page) => { const sid = await session(); const uc = await useCase(page); if (!sid || !uc) return ''; await page.goto(`${APP}/#/build/${sid}/${uc}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000); return `${sid}/${uc}`; };
export const mvpWizard = async (page) => { const sid = await session(); const uc = await useCase(page); if (!sid || !uc) return false; await page.goto(`${APP}/#/implement/${sid}/${uc}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000); return true; };
export { blocked };

import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { inflateSync } from 'node:zlib';

export async function docNames(page) {
  if (!(await reviewPage(page))) return null;
  await page.locator('[data-overview-documents], [data-docs-made], button:has-text("Documents")').first().click({ timeout: 8000 }).catch(() => {});
  await settle(page, 2500);
  return page.locator('[data-doc-file]').evaluateAll((l) => l.map((x) => x.dataset.docFile));
}
export async function downloadDoc(page, name) {
  const [d] = await Promise.all([page.waitForEvent('download', { timeout: 90000 }), page.getByRole('button', { name: `Download ${name}`, exact: true }).first().click()]);
  const p = `${a.out}/nw7_${name.replace(/[^\w.-]/g, '_')}`; await d.saveAs(p); return p;
}
export const zipText = (p) => { try { return execFileSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nsys.stdout.write("".join(z.read(n).decode("utf8","ignore") for n in z.namelist() if n.endswith(".xml")))', p], { maxBuffer: 1 << 28 }).toString('utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '); } catch { return ''; } };
export const zipList = (p) => { try { return execFileSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nsys.stdout.write("\\n".join(z.namelist()))', p]).toString().split('\n').filter(Boolean); } catch { return []; } };
export function pdfInfo(buf) {
  const s = buf.toString('latin1'); const pages = (s.match(/\/Type\s*\/Page[^s]/g) || []).length; let text = '';
  for (const m of s.matchAll(/stream\r?\n([\s\S]*?)\r?\nendstream/g)) { try { text += inflateSync(Buffer.from(m[1], 'latin1')).toString('latin1').match(/\((?:\\.|[^\\)])*\)\s*Tj|\[(?:[^\]]*)\]\s*TJ/g)?.join(' ') ?? ''; } catch { /* not flate */ } }
  return { pages, text: text.replace(/\\\(|\\\)/g, '').replace(/[()[\]]|\s*T[jJ]/g, ' ').replace(/\s+/g, ' '), fonts: [...new Set([...s.matchAll(/\/BaseFont\s*\/([A-Za-z0-9+_-]+)/g)].map((m) => m[1]))] };
}
export const docText = async (page, ext) => {
  const names = await docNames(page); if (!names) return { why: 'no --session' };
  const name = names.find((n) => n.toLowerCase().endsWith(ext)); if (!name) return { why: `no ${ext} among the saved documents ${names.join(',') || '(none)'}; run journey_docs.mjs --session first` };
  const path = await downloadDoc(page, name); return { name, path, text: ext === '.pdf' ? pdfInfo(readFileSync(path)).text : zipText(path) };
};
export const pptxXml = (p) => JSON.parse(execFileSync('python3', ['-I', '-c', 'import sys,zipfile,json\nz=zipfile.ZipFile(sys.argv[1])\nprint(json.dumps({n: z.read(n).decode("utf8","ignore") for n in z.namelist() if n=="ppt/presentation.xml" or (n.startswith("ppt/slides/slide") and n.endswith(".xml"))}))', p], { maxBuffer: 1 << 28 }).toString('utf8'));
