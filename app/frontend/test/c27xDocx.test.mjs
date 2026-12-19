// C27 (REQ-564): the Word document is an executive document: strategic cover, its own executive summary page, purpose, domains list,
// color and a chart picture per use case. buildDocx(m, theme, { chartPng }) takes an async SVG -> PNG bytes rasterizer. Fails on 49c0dc3b7.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { ARGS, DOMAINS, IDS, flat, charts } from './c27x_fixture.mjs';
import { sameUseCaseId } from '../../shared/useCaseId.mjs';

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const seen = [];
const chartPng = async (svg) => { seen.push(svg); return new Uint8Array(PNG); };
const m = buildDocModel({ ...ARGS, options: defaultDocOptions('English') });
const out = await buildDocx(m, resolveTheme('original', 'databricks', '', 'light'), { chartPng });
const zip = await JSZip.loadAsync(out instanceof Uint8Array || Buffer.isBuffer(out) ? out : await out.arrayBuffer());
const xml = await zip.file('word/document.xml').async('string');
const paras = [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((x) => x[0]);
const text = (p) => flat(p.replace(/<\/w:t>/g, ' </w:t>'));
const headingAt = (re) => paras.findIndex((p) => /w:pStyle w:val="Heading|w:val="Title"/.test(p) && re.test(text(p)));

test('B1: the cover reads Strategic AI Use Cases, Databricks', () => {
  const head = paras.slice(0, 15).map(text).join(' ');
  assert.match(head, /Strategic AI Use Cases/i); assert.match(head, /Databricks/i);
});
// c19 REQ-564 (Amr verbatim: "execu summey very short, not in own page, no domains list"): fails on 7a60eef90.
test('B2: REQ-820 the executive summary is a heading and fits one page, with no page break before the next section', () => {
  const i = headingAt(/Executive summary/i); assert.ok(i >= 0, 'heading');
  const j = paras.findIndex((p, k) => k > i && /w:pStyle w:val="Heading/.test(p));
  const body = paras.slice(i + 1, j);
  const n = body.map(text).join(' ').split(' ').filter((w) => /[A-Za-z]{2,}/.test(w)).length;
  assert.ok(n <= 300, `summary words ${n} <= 300 (fits one page, REQ-820)`);
  assert.ok(!/w:type="page"|w:pageBreakBefore/.test([...body, paras[j]].join('')), 'not its own page');
});
test('B3: a purpose section', () => { assert.ok(headingAt(/What this (catalog|document) is for/i) >= 0); });
test('B4: REQ-564 no business domains list section', () => {
  assert.equal(headingAt(/Business domains/i), -1, 'no Business domains heading');
});
test('B5: a chart picture per use case, 6+ chart types, from the shared chart contract', () => {
  const media = Object.keys(zip.files).filter((f) => f.startsWith('word/media/'));
  assert.ok(media.length >= 1 && (xml.match(/<pic:pic/g) || []).length >= IDS.length, `pictures ${(xml.match(/<pic:pic/g) || []).length}`);
  const list = seen.flatMap(charts);
  for (const id of IDS) assert.ok(list.some((c) => sameUseCaseId(c.uc, id)), `${id} has a chart`);
  assert.ok(new Set(list.map((c) => c.type)).size >= 6, `types ${[...new Set(list.map((c) => c.type))]}`);
});
test('B6: colorful (5+ distinct cell shadings)', () => {
  const f = new Set([...xml.matchAll(/w:shd [^>]*w:fill="([0-9A-Fa-f]{6})"/g)].map((x) => x[1].toUpperCase()).filter((c) => c !== 'FFFFFF'));
  assert.ok(f.size >= 5, `${f.size} shadings`);
});

// T-751-01 (REQ-751): a use case with a data journey gets a technical section naming its own tables and the Databricks steps.
test('T-751-01: the Word use case has a technical architecture and data journey table', async () => {
  const journey = [{ step: 'Point of sale emits sales events', databricks_feature: 'Auto Loader', tables: ['main.s.sales'] }, { step: 'Planner approves the reorder in the App', databricks_feature: 'Databricks Apps', tables: [] }];
  const useCases = ARGS.useCases.map((u, i) => (i === 0 ? { ...u, 'Data Journey': journey } : u));
  const mj = buildDocModel({ ...ARGS, useCases, options: defaultDocOptions('English') });
  const z = await JSZip.loadAsync(await buildDocx(mj, resolveTheme('original', 'databricks', '', 'light'), { chartPng }));
  const t = flat((await z.file('word/document.xml').async('string')).replace(/<\/w:t>/g, ' </w:t>'));
  assert.match(t, /Technical architecture and data journey/); assert.match(t, /Auto Loader/); assert.match(t, /main\.s\.sales/); assert.match(t, /approves the reorder/);
  assert.equal(t.split('Technical architecture and data journey').length - 1, 1, 'only the use case that has a journey');
});

// T-751-02 (REQ-751): the technical section carries a drawn architecture diagram (one picture, one box per journey step), not only the table.
test('T-751-02: a use case with a data journey draws an architecture diagram picture', async () => {
  const journey = [{ step: 'Point of sale emits sales events', databricks_feature: 'Auto Loader', tables: ['main.s.sales'] }, { step: 'Planner approves the reorder in the App', databricks_feature: 'Databricks Apps', tables: [] }];
  const useCases = ARGS.useCases.map((u, i) => (i === 0 ? { ...u, 'Data Journey': journey } : u));
  const mj = buildDocModel({ ...ARGS, useCases, options: defaultDocOptions('English') });
  const before = seen.length;
  const z = await JSZip.loadAsync(await buildDocx(mj, resolveTheme('original', 'databricks', '', 'light'), { chartPng }));
  const drawn = seen.slice(before).filter((s) => /data-chart="journey"/.test(s));
  assert.equal(drawn.length, 1, 'one diagram, only for the use case that has a journey');
  assert.equal((drawn[0].match(/data-step="/g) || []).length, 2); assert.match(drawn[0], /Auto Loader/); assert.match(drawn[0], /main\.s\.sales/);
  const x = await z.file('word/document.xml').async('string');
  const at = x.indexOf('Technical architecture and data journey');
  assert.ok(at >= 0 && /descr="[^"]*Technical architecture and data journey"/.test(x.slice(at)), 'the diagram picture sits right after the technical heading');
});
