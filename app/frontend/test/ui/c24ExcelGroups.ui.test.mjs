// C24 (REQ-503 part, REQ-465): the Excel step groups its columns (group tick: all / some / none, column ticks under it), the xlsx has only the
// ticked columns, and the ID cell of each row links to that use case in the App (#/review/<run>/<id>, the link the App already opens).
import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_SESSIONS, REVIEW_STATE } from './reviewFixtures.js';
import { EXCEL_COLUMNS, EXCEL_GROUPS, defaultDocOptions } from '../../src/lib/docgen/docOptions.js';
import { buildDocModel } from '../../src/lib/docgen/docModel.js';
import { buildXlsx } from '../../src/lib/docgen/xlsxDoc.js';

const require = createRequire(import.meta.url);
const JSZip = require('jszip');
const readXlsx = require('read-excel-file/node');
const useCasesSheet = (sheets) => sheets.find((s) => s.sheet === 'Use cases');

test.after(closeBrowser);

const GENERATED = '/Workspace/Users/me@example.com/inspire_out';
const SESSIONS = REVIEW_SESSIONS.map((s, i) => (i === 0 ? { ...s, generation_path: GENERATED, output_language: 'English' } : s));
const PICKED = ['Predict churn', 'Score upsell'];

function backend() {
  const calls = { saves: [] };
  const mount = (app) => {
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
    app.post('/api/inspire/docs/save', (req, res) => {
      calls.saves.push(req.body);
      res.json({ path: `${req.body.folder}/${req.body.name}`, name: req.body.name, size: 1 });
    });
    app.get('/api/workspace/list', (_req, res) => res.json({ files: [] }));
  };
  return { calls, mount };
}
const currentPage = (dialog) => dialog.locator('[data-docs-page]:visible').first().getAttribute('data-docs-page');
const next = (dialog) => dialog.getByRole('button', { name: /^Next/ }).click();
const checked = (loc) => loc.getAttribute('aria-checked');
async function openColumns(mount) {
  const ui = await openUi('results', { ...REVIEW_STATE, sessions: SESSIONS }, '', { mount });
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
  for (const n of PICKED) await ui.page.getByRole('checkbox', { name: `Select ${n}`, exact: true }).check();
  await ui.page.locator('[data-value-bulk-bar]').getByRole('button', { name: /Generate docs/ }).click();
  const dialog = ui.page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor();
  for (let i = 0; i < 6 && (await currentPage(dialog)) !== 'columns'; i += 1) await next(dialog);
  return { ui, dialog };
}
const sheetXml = async (b64) => {
  const zip = await JSZip.loadAsync(Buffer.from(b64, 'base64'));
  return zip.file('xl/worksheets/sheet2.xml').async('string'); // GI-2: the Summary is sheet 1, Use cases sheet 2
};

test('groups: every Excel column is in exactly one of at least 3 groups', () => {
  assert.ok(EXCEL_GROUPS.length >= 3);
  const all = EXCEL_GROUPS.flatMap((g) => g.columns);
  assert.deepEqual([...all].sort(), EXCEL_COLUMNS.map((c) => c.id).sort());
  assert.equal(new Set(all).size, all.length);
});

test('(a)(b) the Excel step shows group ticks with their column ticks; the group tick is all / some / none', async () => {
  const { ui, dialog } = await openColumns(backend().mount);
  try {
    const groups = dialog.locator('[data-doc-group]');
    assert.ok((await groups.count()) >= 3, 'at least 3 group ticks');
    for (const g of EXCEL_GROUPS) {
      const box = dialog.locator(`[data-doc-group-box="${g.id}"]`);
      assert.equal(await box.locator('[data-doc-column]').count(), g.columns.length, `${g.id} lists its columns`);
      assert.equal(await dialog.locator(`[data-doc-group="${g.id}"]`).count(), 1);
    }
    const g = EXCEL_GROUPS.find((x) => x.columns.length >= 2);
    const tick = dialog.locator(`[data-doc-group="${g.id}"]`);
    const cols = g.columns.map((id) => dialog.locator(`[data-doc-column="${id}"]`));
    await tick.click(); // click until none (all -> none, some -> all)
    if ((await checked(tick)) !== 'false') await tick.click();
    assert.equal(await checked(tick), 'false', 'group unticked');
    for (const c of cols) assert.equal(await checked(c), 'false', 'every column of the group is unticked');
    await cols[0].click();
    assert.equal(await checked(cols[0]), 'true');
    assert.equal(await checked(tick), 'mixed', 'one column of an unticked group: indeterminate');
    await tick.click();
    assert.equal(await checked(tick), 'true', 'a mixed group ticks all');
    for (const c of cols) assert.equal(await checked(c), 'true');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('(c)(d) the generated xlsx has only the ticked columns and the ID cell links the use case in the App', async () => {
  const be = backend();
  const { ui, dialog } = await openColumns(be.mount);
  try {
    const off = EXCEL_GROUPS.find((x) => !x.columns.includes('id') && x.columns.length >= 2);
    const tick = dialog.locator(`[data-doc-group="${off.id}"]`);
    if ((await checked(tick)) !== 'false') await tick.click();
    if ((await checked(tick)) !== 'false') await tick.click();
    assert.equal(await checked(tick), 'false');
    for (let i = 0; i < 3 && (await currentPage(dialog)) !== 'review'; i += 1) await next(dialog);
    await dialog.getByRole('button', { name: /Generate \d+ files?$/ }).click();
    const end = Date.now() + 90000;
    while (!be.calls.saves.some((s) => s.name.endsWith('.xlsx')) && Date.now() < end) await new Promise((r) => setTimeout(r, 100));
    const save = be.calls.saves.find((s) => s.name.endsWith('.xlsx'));
    assert.ok(save, 'an xlsx was saved');
    const rows = useCasesSheet(await readXlsx(Buffer.from(save.content_base64, 'base64'))).data;
    const want = EXCEL_COLUMNS.filter((c) => defaultDocOptions().columns.includes(c.id) && !off.columns.includes(c.id)).map((c) => c.label);
    // RC11K3-K12-01: a column per strategy level and per row filter always follows the ticked columns.
    assert.deepEqual(rows[0].slice(0, want.length), want, 'exactly the ticked columns, in the existing order');
    assert.ok(rows[0].slice(want.length).every((h) => /^(Strategy level \d+|Filter: .+)$/.test(h)), 'only strategy-level and filter columns follow');
    assert.ok(!want.some((l) => off.columns.map((id) => EXCEL_COLUMNS.find((c) => c.id === id).label).includes(l)));
    const xml = await sheetXml(save.content_base64);
    assert.match(xml, /HYPERLINK\("[^"]*#\/review\/42\/AI01-UC01"/, 'row 1 ID cell links to #/review/<run>/<use case id>');
  } finally { await ui.close(); }
});

const UCS = [
  { No: 'N01-U01', Name: 'Predict delay risk', Statement: 's', Solution: 'x', Subdomain: 'Ops', inspire_score: '9.1', domain: 'Ops' },
  { No: 'N02-U01', Name: 'Win back members', Statement: 's2', Solution: 'x', Subdomain: 'CRM', inspire_score: '8.0', domain: 'CRM' },
];
test('(d) buildXlsx: the ID cell of every row is a hyperlink to that use case, the id is URL-encoded; without an App address it stays plain text', async () => {
  const model = { ...buildDocModel({ businessName: 'A', useCases: UCS, values: {}, options: defaultDocOptions('English') }), appUrl: 'https://app.example.com', sessionId: '42' };
  const blob = await buildXlsx(model, ['id', 'name']);
  const buf = Buffer.from(await blob.arrayBuffer());
  const xml = await sheetXml(buf.toString('base64'));
  assert.match(xml, /HYPERLINK\("https:\/\/app\.example\.com\/#\/review\/42\/AI01-UC01"/);
  assert.match(xml, /HYPERLINK\("https:\/\/app\.example\.com\/#\/review\/42\/AI02-UC01"/);
  const rows = useCasesSheet(await readXlsx(buf)).data;
  assert.deepEqual(rows[0], ['ID', 'Use case']);
  const plain = Buffer.from(await (await buildXlsx({ ...model, appUrl: '' }, ['id', 'name'])).arrayBuffer());
  assert.doesNotMatch(await sheetXml(plain.toString('base64')), /HYPERLINK/);
  assert.equal(useCasesSheet(await readXlsx(plain)).data[1][0], 'AI01-UC01');
});

// RC2-W4-08 (T-DOC-06): the sheet is named, and a column per strategy level holds the goal each use case serves at that level (the paths the PDF strategy section reads).
test('(e) buildXlsx: named sheet and a column per strategy level from the use cases\' strategy paths', async () => {
  const ucs = [
    { ...UCS[0], 'Strategy Alignment': JSON.stringify([{ id: 'S1', path: 'Grow > Retention', evidence: 'e' }, { id: 'S2', path: 'Grow > Loyalty', evidence: 'e' }]) },
    { ...UCS[1], 'Strategy Alignment': JSON.stringify([{ id: 'S3', path: 'Operate', evidence: 'e' }]) },
  ];
  const model = buildDocModel({ businessName: 'A', useCases: ucs, values: {}, options: defaultDocOptions('English') });
  const buf = Buffer.from(await (await buildXlsx(model, ['id', 'name', 'strategy_levels'], null, ucs)).arrayBuffer());
  const sheets = await readXlsx(buf);
  assert.deepEqual(sheets.map((s) => s.sheet), ['Summary', 'Use cases', 'By domain', 'Data used']);
  const rows = useCasesSheet(sheets).data;
  assert.deepEqual(rows[0], ['ID', 'Use case', 'Strategy level 1', 'Strategy level 2']);
  assert.deepEqual(rows[1].slice(2), ['Grow', 'Retention; Loyalty']);
  assert.deepEqual(rows[2].slice(2), ['Operate', null]);
  const named = useCasesSheet(await readXlsx(Buffer.from(await (await buildXlsx(model, ['id', 'name', 'strategy_levels'], null, ucs, ['Pillar', ''])).arrayBuffer()))); // RC2-W4-08b: the run's level names head the columns, a missing one falls back
  assert.deepEqual(named.data[0], ['ID', 'Use case', 'Pillar', 'Strategy level 2']);
  const off = useCasesSheet(await readXlsx(Buffer.from(await (await buildXlsx(model, ['id', 'name'], null, ucs)).arrayBuffer())));
  assert.deepEqual(off.data[0], ['ID', 'Use case', 'Strategy level 1', 'Strategy level 2'], 'unticked: the strategy columns stay (RC11K3-K12-01 always)');
  const none = useCasesSheet(await readXlsx(Buffer.from(await (await buildXlsx(model, ['id', 'name', 'strategy_levels'])).arrayBuffer())));
  assert.deepEqual(none.data[0], ['ID', 'Use case'], 'no strategy data: no strategy columns');
});

// GI-2 (REQ-622, REQ-623, REQ-656): the Excel is 4 sheets; the Use cases sheet has a filter on every column, a frozen header and ID, 15-20 useful columns by default (REQ-656 supersedes 'every field'), and linked IDs.
const NOVA = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');
const DOMAINS = ['Supply chain', 'Sales', 'Finance', 'Operations', 'People', 'Risk', 'Service'];
const BIG = Array.from({ length: 600 }, (_, i) => ({
  No: `N${String(Math.floor(i / 6) + 1).padStart(2, '0')}-U${String((i % 6) + 1).padStart(2, '0')}`, Name: `Use case ${i + 1}`, Statement: `Statement ${i + 1}`, Solution: `Story ${i + 1}`,
  Subdomain: `Sub ${i % 5}`, 'Business Domain': DOMAINS[i % 7], inspire_score: String(((i * 37) % 60) / 10 + 4), 'Tables Involved': `main.s.t${i % 40}, main.s.t${(i + 7) % 40}`,
  Sponsor: 'COO', Beneficiary: 'Planners', 'Analytics Technique': 'Classification', Quality: 'High', priority_score: String((i % 5) + 1),
}));
const BIG_VALUES = Object.fromEntries(BIG.map((u, i) => [u.No, { amount: 100000 * (i + 1), currency: 'USD', status: 'calculated', yearly: [1, 2, 3].map((year) => ({ year, low: year * 10, likely: year * 20, high: year * 30 })) }]));
const sheetsOf = async (blob) => {
  const zip = await JSZip.loadAsync(Buffer.from(await blob.arrayBuffer()));
  const book = await zip.file('xl/workbook.xml').async('string');
  const names = [...book.matchAll(/<sheet [^>]*name="([^"]+)"/g)].map((m) => m[1]);
  const xml = Object.fromEntries(await Promise.all(names.map(async (n, i) => [n, await zip.file(`xl/worksheets/sheet${i + 1}.xml`).async('string')])));
  return { zip, names, xml, strings: (await zip.file('xl/sharedStrings.xml')?.async('string')) || '' };
};
test('GI-2 the workbook: 4 sheets, filter and frozen header and ID, 15-20 columns by default, linked IDs, Summary with mark and run link', async () => {
  const model = { ...buildDocModel({ businessName: 'Acme', useCases: BIG, values: BIG_VALUES, options: defaultDocOptions('English') }), appUrl: 'https://x.app', sessionId: '42', nova: { bytes: NOVA } };
  const blob = await buildXlsx(model, defaultDocOptions('English').columns, null, BIG);
  const out = process.env.GI_XLSX_OUT;
  if (out) (await import('node:fs')).writeFileSync(`${out}/go_inspire_600_use_cases.xlsx`, Buffer.from(await blob.arrayBuffer()));
  const { zip, names, xml, strings } = await sheetsOf(blob);
  assert.deepEqual([...names].sort(), ['By domain', 'Data used', 'Summary', 'Use cases']);
  const uc = xml['Use cases'];
  assert.match(uc, /<autoFilter ref="A1:/);
  assert.match(uc, /<pane [^>]*xSplit="1"/);
  assert.match(uc, /<pane [^>]*ySplit="1"/);
  const book = await readXlsx(Buffer.from(await blob.arrayBuffer()));
  const data = (name) => book.find((s) => s.sheet === name).data;
  const rows = data('Use cases');
  assert.ok(rows[0].length >= 15 && rows[0].length <= 20, `REQ-656: 15-20 columns, got ${rows[0].length}`);
  for (const h of ['Domain', 'Score', 'Value (USD)', 'Sponsor', 'Tables', 'KPIs']) assert.ok(rows[0].includes(h), `header ${h}`);
  assert.ok(!rows[0].includes('Open'), 'REQ-656: no Open column; the ID cell is the link');
  assert.equal(rows.length, 601);
  const id = model.useCases[0].id;
  const url = `https://x.app/#/review/42/${id}`;
  assert.match(uc, new RegExp(`<c r="A2"[^>]*>\\s*<f>HYPERLINK\\("${url.replace(/[/.#]/g, '\\$&')}"`), 'A2 links the use case');
  assert.match(uc, /<fill>|<cols>/);
  const sum = xml.Summary;
  assert.ok(`${sum}${strings}`.includes('go/inspire'), 'Summary names go/inspire');
  assert.ok(sum.includes('https://x.app/#/review/42"'), 'Summary links the run');
  assert.ok(Object.keys(zip.files).some((f) => f.startsWith('xl/media/')), 'Summary has the mark image');
  const all = `${strings}${Object.values(xml).join('')}`;
  assert.ok(!all.includes('Databricks go/inspire AI'), 'no retired product name');
  assert.match(xml['By domain'], /HYPERLINK\(/, 'top use case per domain is linked');
  assert.equal(data('By domain').length, 8, 'one row per domain plus the header');
  assert.equal(data('Data used').length, 41, 'one row per table plus the header');
});
