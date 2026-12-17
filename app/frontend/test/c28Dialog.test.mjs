// C28 (REQ-567 REQ-570 REQ-572): the Generate docs dialog. Overall documents are Excel, PDF and PowerPoint only; the infographic is per use case,
// Landscape or Portrait, with a style picker; the last step "Vibe your docs" carries a text and a logo that reach the options, the LLM calls and the covers.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentModel } from '../src/lib/docgen/agentModel.js';
import * as O from '../src/lib/docgen/docOptions.js';
import * as G from '../src/lib/generateDocs.js';
import * as I from '../src/lib/docgen/infographicApi.js';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const uc = (id, name) => ({ No: id, Name: name, usecase: name, 'Business Domain': 'Logistics', Subdomain: 'Delivery', type: 'Opportunity', Statement: 'Planners cannot see late deliveries early.',
  Solution: 'A model flags late deliveries.', 'Inspire Score': 8.7, Quality: 'Very High', 'Quality Score': 4.3, best_of_best: 'N' });
const ARGS = { businessName: 'Acme', useCases: [uc('P01-U01', 'Predict late deliveries'), uc('P01-U02', 'Cover a quiet depot')], values: {}, summary: ['Acme ships daily.'], foundations: [], language: 'English', date: '2026-11-27' };
const LOGO = { name: 'brand.png', type: 'image/png', size: 70, dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==' };

test('(a) overall documents are exactly Excel, PDF and PowerPoint; the infographic is per use case only', () => {
  assert.deepEqual([...O.kindsForLayout('one')].sort(), ['pdf', 'pptx', 'xlsx']);
  assert.ok(O.kindsForLayout('each').includes('infographic'), 'per use case offers the infographic');
  const d = O.defaultDocOptions('English');
  assert.ok(!d.kinds.includes('infographic'), 'the default overall run has no infographic');
  const all = O.planFiles({ ...d, layout: 'one', kinds: ['infographic', 'pdf', 'xlsx', 'pptx'], businessName: 'Acme' }, ARGS.useCases);
  assert.ok(!all.some((f) => f.kind === 'infographic'), 'no overall infographic file is planned');
  const each = O.planFiles({ ...d, layout: 'each', kinds: ['infographic'], businessName: 'Acme', orientation: 'portrait' }, ARGS.useCases);
  assert.equal(each.length, 2, 'one infographic per use case');
  assert.ok(each.every((f) => f.kind === 'infographic' && f.useCaseIds.length === 1 && f.orientation === 'portrait'));
  assert.equal(new Set(each.map((f) => f.name)).size, 2);
});

test('(a2) switching to each use case ticks the infographic, and back to overall drops it (REQ-570)', () => {
  const d = O.defaultDocOptions('English');
  assert.ok(O.kindsOnLayout(d.kinds, 'each').includes('infographic'), 'the copy says each use case also makes an infographic');
  assert.equal(O.kindsOnLayout(O.kindsOnLayout(d.kinds, 'each'), 'one').includes('infographic'), false);
  assert.equal(O.kindsOnLayout(['infographic', 'pdf'], 'each').filter((k) => k === 'infographic').length, 1);
});

test('(b) orientation, style and vibe options have defaults that persist through the options object', () => {
  const d = O.defaultDocOptions('English');
  assert.equal(d.orientation, 'landscape');
  assert.deepEqual(O.ORIENTATIONS.map((o) => o.id), ['landscape', 'portrait']);
  assert.equal(d.vibe, ''); assert.equal(d.logo, null);
  assert.ok('infographicStyle' in d);
});

test('(c) the infographic interface: styles with id, name, thumbnail, and infographicFor(useCase, options)', () => {
  assert.ok(Array.isArray(I.INFOGRAPHIC_STYLES) && I.INFOGRAPHIC_STYLES.length >= 1);
  for (const s of I.INFOGRAPHIC_STYLES) for (const k of ['id', 'name', 'thumbnail']) assert.ok(k in s, `a style has ${k}`);
  const svg = I.infographicFor(ARGS.useCases[0], { orientation: 'portrait', scenario: 'likely', content: ['use_case_story'], theme: 'light', logo: LOGO, businessName: 'Acme', values: {} });
  assert.match(String(svg), /<svg/);
});

test('(d) "Vibe your docs": 3 to 4 industry-agnostic examples, a last step before Review, and the page source wires a text box, examples and a logo upload', () => {
  assert.ok(O.VIBE_EXAMPLES.length >= 3 && O.VIBE_EXAMPLES.length <= 4);
  assert.ok(O.VIBE_EXAMPLES.every((s) => typeof s === 'string' && s.length > 15 && s.length < 200));
  assert.match(read('../src/lib/docgen/docOptions.js'), /'vibe', 'review'/, 'Vibe is the last step before Review'); // REQ-593: the step list moved to docPages
  const pages = read('../src/components/GenerateDocsPages.jsx');
  assert.match(pages, /Your wording/); assert.match(pages, /VIBE_EXAMPLES/); assert.match(pages, /type="file"/); assert.match(pages, /data-docs-vibe/);
});

test('(e) logo checks: PNG, SVG, JPEG only and size-limited', () => {
  assert.equal(O.checkLogo({ type: 'image/png', size: 1000 }), '');
  assert.equal(O.checkLogo({ type: 'image/svg+xml', size: 1000 }), '');
  assert.equal(O.checkLogo({ type: 'image/jpeg', size: 1000 }), '');
  assert.notEqual(O.checkLogo({ type: 'image/gif', size: 1000 }), '');
  assert.notEqual(O.checkLogo({ type: 'image/png', size: O.LOGO_MAX_BYTES + 1 }), '');
});

test('(f) the vibe and the logo reach every generate call and every LLM call', () => {
  const ctx = G.docContext({ vibe: '  Board tone  ', logo: LOGO });
  assert.equal(ctx.vibe, 'Board tone'); assert.equal(ctx.logo, LOGO);
  assert.deepEqual(G.docContext({}), { vibe: '', logo: null });
  const src = read('../src/lib/generateDocs.js');
  assert.match(src, /docs\/translate', \{[^}]*vibe/, 'the translate call carries vibe');
  const require = createRequire(import.meta.url);
  const DT = require('../../backend/lib/docTranslate.js');
  assert.equal(DT.vibeLine(''), '');
  assert.match(DT.vibeLine('Board tone'), /Board tone/);
  assert.ok(DT.vibeLine('x'.repeat(5000)).length < 1200, 'a long vibe is cut');
  const routes = fs.readFileSync(new URL('../../backend/implementRoutes.js', import.meta.url), 'utf8');
  assert.match(routes, /vibeLine\(req\.body\?\.vibe\)/);
});

test('(g) an uploaded logo appears in the PDF cover SVG and the agent model; no logo keeps the cover as before', () => {
  const m = buildAgentModel({ ...ARGS, logo: LOGO, vibe: 'Board tone' });
  assert.equal(m.logo, LOGO); assert.equal(m.vibe, 'Board tone');
  const cover = agentPdfPages({ ...ARGS, logo: LOGO })[0];
  assert.equal(cover.kind, 'cover');
  assert.ok(cover.svg.includes(LOGO.dataUrl), 'the cover svg holds the logo');
  const plain = agentPdfPages(ARGS)[0];
  assert.ok(!plain.svg.includes('data-doc-logo'));
});

// REQ-593 L5b (D8-D11, W1): the wizard opened from one use case, a layout step per document type, "Recommended", the file name, icons on every choice.
const ONE = [uc('AI3-U7', 'Calculate Price Elasticity')];
const fnBody = (src, name) => { const i = src.indexOf(`export function ${name}(`); const j = src.indexOf('\nexport function ', i + 1); return src.slice(i, j < 0 ? undefined : j); };

test('(h) D8: opened for one use case, the wizard starts per use case and skips "Documents for" and "how many files"', () => {
  assert.equal(O.defaultDocOptions('English', ONE.length).layout, 'each', 'one use case means one file per type');
  assert.equal(O.defaultDocOptions('English', 2).layout, 'one');
  const dlg = read('../src/components/GenerateDocsDialog.jsx');
  const pages = read('../src/components/GenerateDocsPages.jsx');
  assert.match(fnBody(pages, 'DocumentsPage'), /single/, 'the Documents page hides the "Documents for" row for one use case');
  assert.match(fnBody(pages, 'LayoutPage'), /single/, 'the language page hides "How many files" for one use case');
  assert.match(dlg, /single/);
});

test('(i) D9: one wizard step per selected document type, to pick its layout', () => {
  const one = (kinds) => O.docPages({ ...O.defaultDocOptions('English', 1), kinds }, true);
  const p = one(['pptx', 'pdf']);
  assert.ok(p.includes('lay_pptx') && p.includes('lay_pdf') && !p.includes('lay_docx'));
  assert.ok(p.indexOf('lay_pptx') > p.indexOf('documents') && p.indexOf('lay_pdf') < p.indexOf('review'));
  assert.ok(one(['xlsx']).every((id) => !id.startsWith('lay_')), 'Excel has its columns step instead');
  assert.deepEqual(O.docPages({ ...O.defaultDocOptions('English', 2), kinds: ['pptx', 'pdf', 'xlsx'] }, false).filter((id) => id.startsWith('lay_')), ['lay_pptx', 'lay_pdf'], 'several use cases get one layout step per selected type too');
});

test('(j) D10: each layout step marks the most suitable choice Recommended and preselects it (infographic for PowerPoint and PDF)', () => {
  assert.equal(O.recommendedLayout('pptx'), 'infographic');
  assert.equal(O.recommendedLayout('pdf'), 'infographic');
  assert.notEqual(O.recommendedLayout('docx'), 'infographic');
  const d = O.defaultDocOptions('English', 1);
  assert.equal(O.layoutOf(d, 'pptx'), 'infographic', 'preselected');
  assert.equal(O.layoutOf({ ...d, layouts: { pptx: 'standard' } }, 'pptx'), 'standard', 'a pick wins');
  const pages = read('../src/components/GenerateDocsPages.jsx');
  assert.match(fnBody(pages, 'LayoutStepPage'), /Recommended/);
  assert.match(fnBody(pages, 'LayoutStepPage'), /INFOGRAPHIC_STYLES|InfographicPicker/, 'the step offers the infographic styles');
});

test('(k) D11: a per use case file is "<AI id>-<UC id> <Use Case Name>_<lang>.<ext>", no run name, invalid characters removed', () => {
  const d = { ...O.defaultDocOptions('English', 1), layout: 'each', kinds: ['pptx', 'pdf'], businessName: 'Acme Run' };
  const names = O.planFiles(d, ONE).map((f) => f.name);
  assert.deepEqual(names, ['AI3-U7 Calculate Price Elasticity_en.pptx', 'AI3-U7 Calculate Price Elasticity_catalog_en.pdf']); // c25_export: the PDF is the catalog
  const odd = O.planFiles({ ...d, kinds: ['pptx'], languages: ['German'] }, [uc('AI3-U7', 'Cut: "cost" / risk? fast*|')]).map((f) => f.name);
  assert.deepEqual(odd, ['AI3-U7 Cut cost risk fast_de.pptx']);
  assert.ok(names.every((n) => !/Acme/.test(n)));
});

test('(l) W1: every choice in the wizard shows an icon', () => {
  const pages = read('../src/components/GenerateDocsPages.jsx');
  for (const fn of ['DocumentsPage', 'LayoutPage', 'IncludePage', 'LayoutStepPage', 'StylePage']) assert.match(fnBody(pages, fn), /\bIcon\b|<(Sun|Moon|Sparkles)\b/, `${fn} shows icons`);
  assert.match(fnBody(pages, 'IncludePage'), /Icon/, 'each block card has its icon');
  assert.match(fnBody(pages, 'LayoutPage'), /Icon/, 'each language-page choice has an icon');
  assert.match(fnBody(pages, 'DocumentsPage'), /Icon[\s\S]*data-doc-scope|data-doc-scope[\s\S]*Icon/, 'the scope choices have icons');
});

test('(m) D14: the PDF layout step has an "Include infographic page" switch, on by default; includeInfographic is false only when turned off', () => {
  const d = O.defaultDocOptions('English', 1);
  assert.equal(d.includeInfographic, true, 'on by default');
  const pdf = O.planFiles({ ...d, layout: 'each', kinds: ['pdf'], businessName: 'Acme' }, ONE);
  assert.equal(pdf[0].includeInfographic, true, 'the PDF file plan carries it');
  assert.equal(O.planFiles({ ...d, includeInfographic: false, layout: 'each', kinds: ['pdf'] }, ONE)[0].includeInfographic, false);
  assert.equal(O.planFiles({ ...d, layout: 'one', kinds: ['pdf'], businessName: 'Acme' }, ARGS.useCases)[0].includeInfographic, true, 'the overall PDF too');
  const pages = read('../src/components/GenerateDocsPages.jsx');
  assert.match(fnBody(pages, 'LayoutStepPage'), /Include infographic page/);
  assert.match(fnBody(pages, 'LayoutStepPage'), /includeInfographic/);
  const gen = read('../src/lib/generateDocs.js');
  assert.match(gen, /includeInfographic/, 'generateDocs hands the option to the PDF build');
});

test('(n) D9: the chosen layout (the recommended one by default) reaches the agent handed to the PDF and PPTX builders', async () => {
  const run = async (layouts) => {
    const seen = {};
    const plan = ['pdf', 'pptx'].map((kind) => ({ name: `a.${kind}`, kind, language: 'English', useCaseIds: ['P01-U01'] }));
    await G.generateDocs({ plan, options: { languages: ['English'], columns: [], style: 'clean', palette: 'default', layouts }, useCases: [{ ...uc('P01-U01', 'Predict late deliveries'), id: 'P01-U01', 'Tracking ID': 'P01-U01' }], values: {}, businessName: 'Acme',
      folder: '/x', post: async () => ({}), inspireDatabase: 'd', warehouseId: 'w', sessionId: 1, onFile: () => {},
      build: async (file, m, theme, options, agent) => { seen[file.kind] = agent.layout; return new Uint8Array([1]); } });
    return seen;
  };
  assert.deepEqual(await run({}), { pdf: 'infographic', pptx: 'infographic' }, 'the recommended layout by default');
  assert.deepEqual(await run({ pdf: 'standard' }), { pdf: 'standard', pptx: 'infographic' }, 'a pick wins, per type');
});

// c25_export (REQ-620, REQ-621): Amr "name the info graph file as infograph and pdf as catalog". With all 600 use cases selected every file is planned and lists every use case.
test('(n) c25_export: the infographic file name has "infograph", the PDF file name has "catalog"; 600 selected use cases are all in the plan of all four kinds', () => {
  const many = Array.from({ length: 600 }, (_, i) => uc(`P${String(Math.floor(i / 20) + 1).padStart(2, '0')}-U${String((i % 20) + 1).padStart(2, '0')}`, `Use case ${i + 1}`));
  const ids = many.map((u) => u.No);
  const d = { ...O.defaultDocOptions('English', 600), businessName: 'Acme Run' };
  const one = O.planFiles({ ...d, layout: 'one', kinds: ['pdf', 'pptx', 'xlsx'] }, many);
  assert.deepEqual(one.map((f) => f.name).sort(), ['Acme_Run_catalog.pdf', 'Acme_Run_deck.pptx', 'Acme_Run_use_cases.xlsx']);
  for (const f of one) assert.deepEqual(f.useCaseIds, ids, `${f.name} lists every use case`);
  const each = O.planFiles({ ...d, layout: 'each', kinds: ['infographic', 'pdf'] }, many);
  const info = each.filter((f) => f.kind === 'infographic'); const cat = each.filter((f) => f.kind === 'pdf');
  assert.equal(info.length, 600); assert.equal(cat.length, 600);
  assert.ok(info.every((f) => /infograph/.test(f.name)) && cat.every((f) => /catalog/.test(f.name)) && !info.some((f) => /catalog/.test(f.name)));
  assert.equal(new Set(each.map((f) => f.name)).size, 1200, 'no two files share a name');
  assert.deepEqual(info.flatMap((f) => f.useCaseIds), ids);
});

// D-C52-17 (Q13 a, INS-AMR-16): one row + scroll per REQ-608 docs#4
test('RC11K3-K12-04: the step bar is one row that scrolls sideways, every step is in it and none is shrunk out of the scroll width', () => {
  const pages = read('../src/components/GenerateDocsPages.jsx');
  const bar = fnBody(pages, 'DocsHeader');
  const ol = bar.match(/<ol className="([^"]*)"/)[1];
  assert.match(ol, /\bflex-nowrap\b/);
  assert.match(ol, /\boverflow-x-auto\b/);
  assert.doesNotMatch(ol, /flex-wrap/);
  assert.match(bar, /pages\.map\(\(p, i\) => \(\s*<li key=\{p\} data-docs-step=\{p\}/, 'every page is a step');
  assert.match(bar, /<li [^>]*className=\{`[^`]*\bshrink-0\b[^`]*\bwhitespace-nowrap\b/, 'a step keeps its full width, so scrollWidth includes it');
});

test('(m) REQ-663: the Style step preview is a full-width scrollable page, not a height-capped strip, and thumbnails fill their card', () => {
  const body = fnBody(read('../src/components/GenerateDocsPages.jsx'), 'StylePage');
  assert.doesNotMatch(body, /\[&>svg\]:max-h-/, 'no height cap on the preview svg');
  assert.match(body, /data-docs-preview[^\n]*overflow-y-auto/, 'a tall page scrolls inside the preview');
  assert.match(body, /data-doc-style-thumb[^\n]*\bw-full\b/, 'thumbnails use the card width');
});

test('C38-C03br3-05: overall files of a chosen subset never take the run-level file name', () => {
  const d = { ...O.defaultDocOptions('English', 2), layout: 'one', kinds: ['xlsx', 'pdf'], businessName: 'Acme' };
  assert.deepEqual(O.planFiles({ ...d, runTotal: 29 }, ARGS.useCases).map((f) => f.name).sort(), ['Acme_catalog_2_selected.pdf', 'Acme_use_cases_2_selected.xlsx']);
  assert.deepEqual(O.planFiles({ ...d, runTotal: 2 }, ARGS.useCases).map((f) => f.name).sort(), ['Acme_catalog.pdf', 'Acme_use_cases.xlsx']);
});

test('REQ-621: an infographic file is named infograph and the PDF is named catalog, in every language', () => {
  const d = { ...O.defaultDocOptions('English', 1), layout: 'each', kinds: ['infographic', 'pdf'], businessName: 'Acme Run', languages: ['English', 'German'] };
  const names = O.planFiles(d, ONE).map((f) => f.name).sort();
  assert.deepEqual(names, ['AI3-U7 Calculate Price Elasticity_catalog_de.pdf', 'AI3-U7 Calculate Price Elasticity_catalog_en.pdf', 'AI3-U7 Calculate Price Elasticity_infograph_de.pdf', 'AI3-U7 Calculate Price Elasticity_infograph_en.pdf']);
});

// C72-SELECTALL-NO-INFOGRAPHIC (REQ-620): a selection can also make the infographic, one per selected use case.
test('(a3) an overall selection offers the infographic and, once ticked, plans one per use case; unticked or unflagged plans none', () => {
  assert.ok(O.kindsOffered('one').includes('infographic'), 'must-fail before: the overall wizard offered pptx, pdf and xlsx only');
  assert.deepEqual(O.kindsOffered('one').filter((k) => k !== 'infographic').sort(), ['pdf', 'pptx', 'xlsx']);
  const d = O.defaultDocOptions('English');
  const on = O.planFiles({ ...d, layout: 'one', kinds: ['infographic', 'pdf', 'xlsx', 'pptx'], selectionInfographic: true, businessName: 'Acme' }, ARGS.useCases);
  assert.equal(on.filter((f) => f.kind === 'infographic').length, ARGS.useCases.length, 'one infographic per selected use case');
  assert.equal(on.length, ARGS.useCases.length + 3, 'plus the three overall files');
  assert.equal(on.filter((f) => f.kind === 'infographic').every((f) => f.useCaseIds.length === 1), true);
  // must-keep: the kind alone, without the wizard's flag, still plans no overall infographic (test a)
  assert.ok(!O.planFiles({ ...d, layout: 'one', kinds: ['infographic', 'pdf'], businessName: 'Acme' }, ARGS.useCases).some((f) => f.kind === 'infographic'));
  assert.equal(O.infographicPlanned({ ...d, layout: 'each', kinds: ['infographic'] }), true);
});
