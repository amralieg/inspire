import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { execFileSync } from 'node:child_process';

const work = mkdtempSync(join(tmpdir(), 'nw7fixE-'));
process.argv.push('--session', 'S1', '--out', work, '--mvps', 'Alpha|Beta');
const { STEPS } = await import('../nw7Steps.mjs');

const pdfBytes = (pages) => {
  const out = ['<< /Type /Catalog /Pages 2 0 R >>', `<< /Type /Pages /Kids [${pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  pages.forEach((p, i) => {
    const w = p.w || 595; const h = p.h || 842;
    const cs = [...(p.rects || []).map((r) => `${r.rgb || '0 0.6 0.6'} rg ${r.x} ${h - r.y - r.h} ${r.w} ${r.h} re f`), ...(p.texts || []).map((t) => `0 g BT /F1 ${t.size || 12} Tf ${t.x} ${h - t.y - (t.size || 12)} Td (${t.s.replace(/[()\\]/g, '\\$&')}) Tj ET`)].join('\n');
    out.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Contents ${5 + i * 2} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`, `<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`);
  });
  let o = '%PDF-1.4\n'; const offs = [];
  out.forEach((x, i) => { offs.push(o.length); o += `${i + 1} 0 obj\n${x}\nendobj\n`; });
  const xr = o.length; o += `xref\n0 ${out.length + 1}\n0000000000 65535 f \n${offs.map((x) => `${String(x).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${out.length + 1} /Root 1 0 R >>\nstartxref\n${xr}\n%%EOF\n`;
  return Buffer.from(o, 'latin1');
};
const zipOf = (entries) => { const dir = mkdtempSync(join(work, 'z-')); for (const [n, b] of Object.entries(entries)) { mkdirSync(dirname(join(dir, n)), { recursive: true }); writeFileSync(join(dir, n), b); } const out = `${dir}.zip`; execFileSync('zip', ['-qrX', out, '.'], { cwd: dir }); return out; };
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const slide = (marker, texts, { pics = [], sz = 1400, box = '<a:off x="0" y="0"/><a:ext cx="1000" cy="1000"/>' } = {}) => `<p:sld><p:cSld><p:spTree><p:sp><p:nvSpPr><p:cNvPr id="1" name="${marker}"/></p:nvSpPr></p:sp><p:sp><p:spPr><a:xfrm>${box}</a:xfrm></p:spPr><p:txBody><a:p>${texts.map((t) => `<a:r><a:rPr lang="en" sz="${sz}"/><a:t>${esc(t)}</a:t></a:r>`).join('')}</a:p></p:txBody></p:sp>${pics.map((n, i) => `<p:pic><p:nvPicPr><p:cNvPr id="${5 + i}" name="${n}"/></p:nvPicPr></p:pic>`).join('')}</p:spTree></p:cSld></p:sld>`;
const pptxOf = (slides, extra = {}) => zipOf({ 'ppt/presentation.xml': '<p:presentation><p:sldSz cx="12192000" cy="6858000"/></p:presentation>', ...Object.fromEntries(slides.map((s, i) => [`ppt/slides/slide${i + 1}.xml`, s])), 'ppt/media/image1.png': 'x', ...extra });
const xlsxOf = (sheets, { drawing = false } = {}) => {
  const styles = '<styleSheet><numFmts count="1"><numFmt numFmtId="164" formatCode="&quot;$&quot;#,##0.00"/></numFmts><cellXfs count="2"><xf numFmtId="0"/><xf numFmtId="164"/></cellXfs></styleSheet>';
  const entries = { 'xl/workbook.xml': `<workbook><sheets>${sheets.map((s, i) => `<sheet name="${s.name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`,
    'xl/_rels/workbook.xml.rels': `<Relationships>${sheets.map((s, i) => `<Relationship Id="rId${i + 1}" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`, 'xl/styles.xml': styles };
  sheets.forEach((s, i) => { entries[`xl/worksheets/sheet${i + 1}.xml`] = `<worksheet><sheetData>${Object.entries(s.rows).map(([r, cells]) => `<row r="${r}">${cells.map((v, k) => { const ref = `${String.fromCharCode(65 + k)}${r}`; return typeof v === 'number' ? `<c r="${ref}" s="${s.fmt ? 1 : 0}"><v>${v}</v></c>` : `<c r="${ref}" t="inlineStr"><is><t>${esc(v)}</t></is></c>`; }).join('')}</row>`).join('')}</sheetData></worksheet>`; });
  if (drawing) { entries['xl/drawings/drawing1.xml'] = '<xdr:wsDr><xdr:pic/></xdr:wsDr>'.replace('<xdr:pic/>', '<xdr:pic><a/></xdr:pic>'); entries['xl/media/image1.png'] = 'x'; }
  return zipOf(entries);
};
const loc = (o = {}) => { const l = { count: async () => (o.count ?? 1), isChecked: async () => !!o.checked, boundingBox: async () => o.box, innerText: async () => o.text || '', click: async () => { if (o.onClick) o.onClick(); }, waitFor: async () => {}, evaluateAll: async (fn) => fn(o.items || []), locator: (s) => (o.kids && o.kids[s]) || loc({ count: 0 }), first: () => l }; return l; };
const stubPage = (docs, ui = {}) => { let last = ''; const page = {
  goto: async () => {}, reload: async () => {}, evaluate: async () => {}, waitForLoadState: async () => {}, waitForTimeout: async () => {},
  waitForEvent: async () => ({ saveAs: async (p) => copyFileSync(docs[last], p) }),
  locator: (sel) => ({ '[data-doc-file]': loc({ items: Object.keys(docs).map((n) => ({ dataset: { docFile: n } })) }), '[data-tune-from-data] input[type=checkbox]': loc({ checked: ui.settings }), '[data-run-value-box]': ui.run ? loc({ box: ui.run }) : loc({ count: 0 }),
    '[data-inspire-value-box]': ui.roi ? loc({ box: ui.roi }) : loc({ count: 0 }), '[data-run-value-box], [data-inspire-value-box]': loc({ count: (ui.run ? 1 : 0) + (ui.roi ? 1 : 0) }), '[data-run-box]': loc(),
    'dialog[open], [role="dialog"]': ui.dialog ? loc({ kids: { '[data-tune-from-data] input[type=checkbox]': loc({ checked: ui.dialog.checked }) }, text: ui.dialog.text }) : loc({ count: 0 }) }[sel] || loc({ count: 0 })),
  getByRole: (role, o = {}) => { if (role === 'checkbox') return loc({ checked: ui.settings }); const n = String(o.name || ''); return loc({ onClick: () => { if (/^Download /.test(n)) last = n.replace(/^Download /, ''); } }); } }; return page; };
const run = async (req, docs, ui, ctx) => { const dir = mkdtempSync(join(work, 'd-')); const named = {}; for (const [n, p] of Object.entries(docs)) { const t = join(dir, n); copyFileSync(p, t); named[n] = t; } return STEPS.find((s) => s.req === req).fn({ page: stubPage(named, ui), vp: 'desktop', ...ctx }); };
const pdf = (pages) => { const p = join(mkdtempSync(join(work, 'p-')), 'x.pdf'); writeFileSync(p, pdfBytes(pages)); return p; };
const txt = (s, x, y, size = 12) => ({ s, x, y, size });
const GOOD_BOX = { x: 0, y: 0, width: 200, height: 100 };

test('REQ-552: ROI box must sit next to the Inspire value box and the Value view option be ticked', async () => {
  const good = await run('REQ-552', {}, { settings: true, run: GOOD_BOX, roi: { x: 210, y: 0, width: 200, height: 100 }, dialog: { checked: true, text: 'Value figures use the records go/inspire counted.' } });
  assert.equal(good.ok, true, good.evidence);
  const far = await run('REQ-552', {}, { settings: true, run: GOOD_BOX, roi: { x: 900, y: 600, width: 200, height: 100 }, dialog: { checked: false, text: 'x' } });
  assert.equal(far.ok, false); assert.match(far.evidence, /next to the Inspire value box|ticked by default/);
});

test('REQ-563: a PDF with text on the page edge and tiny type fails; a readable one passes', async () => {
  const bad = await run('REQ-563', { 'a.pdf': pdf([{ texts: [txt('Edge text', 2, 400, 4)], rects: [{ x: 100, y: 100, w: 100, h: 20 }] }]) });
  assert.equal(bad.ok, false); assert.match(bad.evidence, /closer than 18pt|under 7\.5pt/);
  const good = await run('REQ-563', { 'a.pdf': pdf([{ texts: [txt('Readable heading', 60, 100, 18), txt('Body text here', 60, 200, 11)], rects: [{ x: 60, y: 300, w: 200, h: 20 }] }]) });
  assert.equal(good.ok, true, good.evidence);
  const blank = await run('REQ-563', { 'a.pdf': pdf([{ texts: [] }]) });
  assert.equal(blank.ok, false); assert.match(blank.evidence, /blank/);
});

const summary = (words) => Array.from({ length: words }, (_, i) => `w${i}`).join(' ');
const deck564 = (n, extra = []) => pptxOf([slide('slide:cover', ['go/inspire'], { pics: ['brand:nova'] }), slide('slide:summary', [summary(n)]), slide('slide:uc_info:AI1-UC1', ['AI1-UC1 · x']), slide('slide:infographic', ['At a glance']), ...extra]);
const pdf564 = (extra = '') => pdf([{ texts: [txt('Contents', 60, 60), txt(`Executive Summary 3 ${extra}`, 60, 90)] }, { texts: [txt('Executive Summary', 60, 60), txt('The opportunity. short', 60, 100), txt('Where to start. now', 60, 130)] }]);
const svg564 = (t = 'go/inspire') => { const p = join(mkdtempSync(join(work, 's-')), 'x.svg'); writeFileSync(p, `<svg>${'<rect/>'.repeat(9)}<text>${t}</text></svg>`); return p; };
test('REQ-564: PPTX, PDF and infographic are all judged: short summary, no strategic AI line, no domains list', async () => {
  const bad = await run('REQ-564', { 'a.pptx': deck564(200, [slide('slide:domains', ['Business domains', 'A B C'])]), 'a.pdf': pdf564('Business domains'), 'a_infographic.svg': svg564('Databricks strategic AI') });
  assert.equal(bad.ok, false); assert.match(bad.evidence, /executive summary slide: 1 slides, \d+ words|Business domains|strategic AI/);
  const good = await run('REQ-564', { 'a.pptx': deck564(40), 'a.pdf': pdf564(), 'a_infographic.svg': svg564() });
  assert.equal(good.ok, true, good.evidence);
});

const IGBASE = [txt('At a glance', 60, 60, 20), txt('Problem/Opportunity', 60, 90), txt('Solution', 200, 90), txt('Benefits', 320, 90), txt('Value', 440, 90)];
const igPage = (quads) => ({ texts: [...IGBASE, txt('Problem/Opportunity', 60, 150, 14), txt('Solution', 320, 150, 14), txt('Benefits', 60, 470, 14), txt('Value', 320, 470, 14)], rects: quads.map(([x, y]) => ({ x, y, w: 150, h: 10 })) });
test('REQ-593c: the At a glance page needs a chart in each of its four parts and the include switch on', async () => {
  const names = { 'a.pdf': pdf([{ texts: [txt('what why benefit value', 60, 60)] }]), 'a_infographic.svg': svg564() };
  const words = await run('REQ-593c', names, {}, { includeSwitch: { isChecked: async () => true } });
  assert.equal(words.ok, false); assert.match(words.evidence, /0 infographic pages/);
  const full = [[60, 190], [320, 190], [60, 510], [320, 510]];
  const missing = await run('REQ-593c', { 'a.pdf': pdf([igPage(full.slice(0, 3))]) }, {}, { includeSwitch: { isChecked: async () => true } });
  assert.equal(missing.ok, false); assert.match(missing.evidence, /"Value" draws a chart/);
  const off = await run('REQ-593c', { 'a.pdf': pdf([igPage(full)]) }, {}, { includeSwitch: { isChecked: async () => false } });
  assert.equal(off.ok, false); assert.match(off.evidence, /switch is on by default/);
  const good = await run('REQ-593c', { 'a.pdf': pdf([igPage(full)]) }, {}, { includeSwitch: { isChecked: async () => true } });
  assert.equal(good.ok, true, good.evidence);
});

const ucText = ['AI1-UC1 · Predict churn', 'Problem/Opportunity', 'Customers leave without warning', 'Solution', 'Model scores accounts weekly', 'Benefits', 'Fewer cancellations'];
const deck593f = () => pptxOf([slide('slide:uc_info:AI1-UC1', ucText), slide('slide:infographic', ['Value', 'Benefits']), slide('slide:disclaimer', ['Disclaimer', 'Estimates are generated and need review by your team'])]);
test('REQ-593f: the PDF twin must carry the same headings, disclaimer and use case content as the PPTX', async () => {
  const other = pdf([{ texts: [txt('Unrelated catalog page', 60, 60)] }]);
  const bad = await run('REQ-593f', { 'AI1-UC1 Predict churn.pptx': deck593f(), 'AI1-UC1 Predict churn.pdf': other });
  assert.equal(bad.ok, false); assert.match(bad.evidence, /PDF headings missing|slide words/);
  const twin = pdf([{ texts: [txt('AI1-UC1 Predict churn', 60, 60), txt('Problem/Opportunity', 60, 100), txt('Customers leave without warning', 60, 120), txt('Solution', 60, 160), txt('Model scores accounts weekly', 60, 180), txt('Benefits', 60, 220), txt('Fewer cancellations', 60, 240), txt('Value', 60, 280)] }, { texts: [txt('Disclaimer', 60, 60)] }]);
  const good = await run('REQ-593f', { 'AI1-UC1 Predict churn.pptx': deck593f(), 'AI1-UC1 Predict churn.pdf': twin });
  assert.equal(good.ok, true, good.evidence);
  const noPair = await run('REQ-593f', { 'a.pptx': deck593f() });
  assert.equal(noPair.ok, false);
});

const ucPdfPage = (id) => ({ texts: [txt(id, 60, 60, 16), txt('Problem/Opportunity', 60, 120), txt('Solution', 60, 200), txt('Benefits', 60, 280)] });
test('REQ-593g: every use case needs its own page and slide with the ID in the title', async () => {
  const ids = ['AI1-UC1', 'AI1-UC2'];
  const bad = await run('REQ-593g', { 'run.pdf': pdf([ucPdfPage('AI1-UC1')]), 'run.pptx': pptxOf([slide('slide:uc_info:AI1-UC1', ['Predict churn', 'Problem/Opportunity', 'Solution', 'Benefits'])]) }, {}, { useCaseIds: ids });
  assert.equal(bad.ok, false); assert.match(bad.evidence, /AI1-UC2|starts with the use case ID/);
  const slides = ids.map((id) => slide(`slide:uc_info:${id}`, [`${id} · Name`, 'Problem/Opportunity', 'Solution', 'Benefits']));
  const good = await run('REQ-593g', { 'run.pdf': pdf(ids.map(ucPdfPage)), 'run.pptx': pptxOf(slides) }, {}, { useCaseIds: ids });
  assert.equal(good.ok, true, good.evidence);
});

const brandedDocs = (o = {}) => ({
  'a.pdf': pdf([{ texts: [txt(o.pdfName ?? 'go/inspire', 60, 60)] }, { texts: [txt(o.footer ?? 'go/inspire', 60, 800, 9)], rects: o.mark === false ? [] : [{ x: 40, y: 796, w: 12, h: 12, rgb: '0.05 0.07 0.2' }] }]),
  'a.pptx': pptxOf([slide('slide:cover', [o.deckName ?? 'go/inspire'], { pics: o.nova === false ? ['Picture 1'] : ['brand:nova'] })]),
  'a.xlsx': xlsxOf([{ name: 'Summary', rows: { 1: [o.xName ?? 'go/inspire'] } }], { drawing: o.drawing !== false }),
  'a_infographic.svg': (() => { const p = join(mkdtempSync(join(work, 's-')), 'x.svg'); writeFileSync(p, `<svg>${o.svgNova === false ? '' : '<svg data-part="nova"></svg>'}<text>go/inspire</text></svg>`); return p; })() });
test('REQ-624: go/inspire name and the Nova mark must be on the PDF, PPTX, Excel and infographic', async () => {
  const good = await run('REQ-624', brandedDocs());
  assert.equal(good.ok, true, good.evidence);
  const noMarks = await run('REQ-624', brandedDocs({ mark: false, nova: false, drawing: false, svgNova: false }));
  assert.equal(noMarks.ok, false); assert.match(noMarks.evidence, /Nova mark is drawn|brand:nova|Nova picture|infographic has/);
  const noName = await run('REQ-624', brandedDocs({ pdfName: 'inspire report', xName: 'Summary only' }));
  assert.equal(noName.ok, false);
});

const T757 = 'Use Cases: Assets and DBUs by Product';
const head757 = ['Use case', 'Job $DBUs', 'App $DBUs', 'Lakebase $DBUs', 'Warehouse $DBUs', '$DBUs Total'];
const wb757 = (rows, fmt = true) => xlsxOf([{ name: 'Inspire', fmt, rows: { 1: ['Summary'], 2: ['Runs', 3], 20: [T757], 21: head757, ...rows } }]);
test('REQ-757-c27: the Inspire tab bottom table lists every deployed MVP with totals and formatted numbers', async () => {
  const ctx = { mvps: ['Alpha', 'Beta'] };
  const scatter = xlsxOf([{ name: 'Other', rows: { 1: [T757, 'DBUs Total', 'warehouse'] } }]);
  const bad = await run('REQ-757-c27', { 'a.xlsx': scatter }, {}, ctx);
  assert.equal(bad.ok, false); assert.match(bad.evidence, /no Inspire tab/);
  const missing = await run('REQ-757-c27', { 'a.xlsx': wb757({ 22: ['Alpha', 1, 2, 3, 4, 10] }) }, {}, ctx);
  assert.equal(missing.ok, false); assert.match(missing.evidence, /"Beta" is a row/);
  const wrong = await run('REQ-757-c27', { 'a.xlsx': wb757({ 22: ['Alpha', 1, 2, 3, 4, 10], 23: ['Beta', 1, 1, 1, 1, 9] }) }, {}, ctx);
  assert.equal(wrong.ok, false); assert.match(wrong.evidence, /Total 9 equals/);
  const plain = await run('REQ-757-c27', { 'a.xlsx': wb757({ 22: ['Alpha', 1, 2, 3, 4, 10], 23: ['Beta', 1, 1, 1, 1, 4] }, false) }, {}, ctx);
  assert.equal(plain.ok, false); assert.match(plain.evidence, /no number format/);
  const good = await run('REQ-757-c27', { 'a.xlsx': wb757({ 22: ['Alpha', 1, 2, 3, 4, 10], 23: ['Beta', 1, 1, 1, 1, 4] }) }, {}, ctx);
  assert.equal(good.ok, true, good.evidence);
});
