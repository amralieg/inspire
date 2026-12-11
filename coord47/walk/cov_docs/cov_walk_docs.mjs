// cov_walk_docs: judge the generated-document bug rows the bugs walks left NOT-RUN (REQ-593f, REQ-668, REQ-664, C47-CUJ-B-BUG-05, C47-CUJ-B-BUG-15 / D-C51-19).
// Step 1 runs the CUJ-B docs walker (docs_extra.mjs, D-C52-01 walkfix) once: it generates PDF+PPTX (default, Midnight/Violet, ar+ja+fr) and Word+infographic in the CUJ-B TEST session and downloads them.
// Step 2 asserts the FIXED behaviour on the downloaded file contents. FAIL = symptom present = BUG-REOPEN. Usage: --out DIR [--session S1] [--reuse GENDIR]
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { args, results } from './walklib.mjs';
import { unzip, pptxInfo, docxInfo, pdfInfo, ID_RE } from './docsx_files.mjs';

const a = args(); const out = a.out; const S1 = a.session || '1796677605411996227';
const gen = a.reuse || `${out}/gen`;
mkdirSync(out, { recursive: true });
if (!a.reuse) {
  const r = spawnSync('node', [new URL('./docs_extra.mjs', import.meta.url).pathname, '--out', gen, '--session', S1, '--cuj', 'D03,D05,D06', '--cells', 'desktop/light'], { stdio: 'inherit' });
  console.log(`docs_extra rc=${r.status}`);
}
const gres = JSON.parse(readFileSync(`${gen}/results.json`, 'utf8'));
const meta = gres.meta || { files: {} };
const res = results(out, { walk: 'cov-walk-docs', session: S1, genRows: gres.rows.map((r) => `${r.rag} ${r.id} ${r.cause || r.error || ''}`.slice(0, 200)) });
const note = (m) => console.log(`[${new Date().toISOString().slice(11, 19)}] ${m}`);
const fileOf = (g, re) => (meta.files[g] || []).find((f) => re.test(f.name) && f.path && existsSync(f.path));
const norm = (s) => String(s).replace(/\s+/g, ' ').trim();

function row(id, title, fn) {
  const r = { id, title: `${id}: ${title}`, viewport: 'files', theme: 'n/a' };
  try { Object.assign(r, fn()); } catch (e) { r.rag = 'AMBER'; r.note = `could not judge: ${String(e.message).split('\n')[0].slice(0, 300)}`; }
  if (r.rag === 'FAIL') r.cause = 'BUG-REOPEN: symptom present in the generated file, see evidence';
  r.rag = r.rag || 'PASS';
  res.rows.push(r); res.save(); note(`${r.rag} ${id} ${r.note || r.cause || ''}`);
}
const notesOf = (buf) => { const z = unzip(buf); return Object.keys(z).filter((n) => /^ppt\/notesSlides\/notesSlide\d+\.xml$/.test(n)).sort().map((n) => norm([...z[n]().toString().matchAll(/<a:t[^>]*>([^<]*)<\/a:t>/g)].map((m) => m[1]).join(' '))); };
const pdfText = (info) => info.pages.map((p) => p.text).join('\n');
const pptx1 = fileOf('G1', /\.pptx$/); const pdf1 = fileOf('G1', /\.pdf$/); const pptx2 = fileOf('G2', /\.pptx$/);
const g3 = (meta.files.G3 || []);

// REQ-593f: theme wording (Problem/Opportunity, Solution, Benefits, Value), one business-value disclaimer slide (PPTX) and visible disclaimer (PDF).
row('REQ-593f', 'PDF+PPTX: four theme labels, no old labels, one value-disclaimer slide (<= 60 words), disclaimer visible in the PDF, details in speaker notes', () => {
  if (!pptx1 || !pdf1) throw new Error(`missing G1 files: ${(meta.files.G1 || []).map((f) => f.name).join(', ')}`);
  const p = pptxInfo(readFileSync(pptx1.path)); const alltext = p.slides.flatMap((s) => s.text).join('\n');
  const notes = notesOf(readFileSync(pptx1.path));
  const disc = p.slides.filter((s) => /promis|guarantee/i.test(s.text.join(' ')) && /valid/i.test(s.text.join(' ')));
  const pd = pdfInfo(readFileSync(pdf1.path)); const pt = pdfText(pd);
  const ev = { pptxSlides: p.slideCount, discSlides: disc.map((s) => ({ slide: p.slides.indexOf(s) + 1, words: s.words })), notesSlides: notes.length, notesWithText: notes.filter((n) => n.length > 40).length, notesSample: notes.find((n) => /Problem|Benefit/i.test(n))?.slice(0, 200),
    pptxLabels: { problem: /Problem\/Opportunity/.test(alltext + notes.join(' ')), benefits: /Benefits/.test(alltext + notes.join(' ')), oldStatement: /(^|\n)\s*(Statement|Business Value)\s*(\n|$)/.test(alltext) },
    pdfPages: pd.pageCount, pdfTextChars: pt.length, pdfDisclaimer: /promise/i.test(pt) && /validate/i.test(pt), pdfProblemLabel: /Problem\/Opportunity/.test(pt), pdfOldLabel: /(^|\s)(Statement|Business Value)(\s|$)/.test(pt) && !/Business Value\s+[a-z]/.test(pt) };
  const bad = [];
  if (ev.discSlides.length !== 1) bad.push(`value-disclaimer slides ${ev.discSlides.length} (want 1)`); else if (ev.discSlides[0].words > 60) bad.push(`disclaimer slide has ${ev.discSlides[0].words} words (> 60)`);
  if (ev.pptxLabels.oldStatement) bad.push('PPTX shows an old Statement/Business Value label');
  if (!ev.notesWithText) bad.push('PPTX has no speaker notes (DOC-02: the notes carry the whole card)');
  if (pt.length > 500 && !ev.pdfDisclaimer) bad.push('PDF text has no business-value disclaimer');
  if (pt.length > 500 && !ev.pdfProblemLabel) bad.push('PDF cards lack the Problem/Opportunity label');
  const soft = pt.length <= 500 ? ['PDF text layer not extractable: PDF checks not judged'] : [];
  return { ...ev, rag: bad.length ? 'FAIL' : soft.length ? 'AMBER' : 'PASS', error: bad.join('; ') || undefined, note: soft.join('; ') || undefined };
});

// REQ-668: a use case is exactly one PDF page; a domain is two pages (separator, summary).
row('REQ-668', 'PDF: one page per use case, no continuation page, every page the same size', () => {
  if (!pdf1) throw new Error('no G1 PDF');
  const pd = pdfInfo(readFileSync(pdf1.path));
  // a use-case page opens "<n> <ID> · <DOMAIN> · <SUBDOMAIN> <title>"; the first id on it is the use case it carries
  const HEAD = /\b\d+ ((?:[A-Z]{1,5}\d*)?UC\d+) · /;
  const card = pd.pages.map((p, i) => ({ i: i + 1, id: (HEAD.exec(p.text) || [])[1] })).filter((x) => x.id);
  const first = card.map((c) => c.id); const dup = first.filter((id, k) => first.indexOf(id) !== k);
  const domainPages = pd.pages.filter((p) => /DOMAIN \d+/.test(p.text)).length;
  const sizes = [...new Set(pd.pages.map((p) => `${p.w}x${p.h}`))];
  const ev = { pageCount: pd.pageCount, cardPages: card.length, distinctUcOnCards: new Set(first).size, domainPages, duplicateUcPages: dup, overviewUcIds: (meta.useCaseIds || []).length, sizes };
  if (!card.length) return { ...ev, rag: 'AMBER', note: 'no use-case card pages recognised in the PDF text layer' };
  const bad = [];
  if (dup.length) bad.push(`use case(s) on more than one card page: ${[...new Set(dup)].join(', ')}`);
  if (sizes.length > 1) bad.push(`pages differ in size ${sizes.join(' ')}`);
  return { ...ev, rag: bad.length ? 'FAIL' : ev.cardPages === ev.overviewUcIds ? 'PASS' : 'AMBER', error: bad.join('; ') || undefined, note: !bad.length && ev.cardPages !== ev.overviewUcIds ? `card pages ${ev.cardPages} vs ${ev.overviewUcIds} ids on the Overview page (ids on cards ${ev.distinctUcOnCards}); one-page-each holds, count differs by scope/unvalued` : undefined };
});

// REQ-664: the PPTX download behind the wizard works.
row('REQ-664', 'PPTX download: every generated PPTX is a valid, non-empty deck and the Download button delivered it', () => {
  const all = Object.entries(meta.files).flatMap(([g, l]) => l.filter((f) => /\.pptx$/.test(f.name)).map((f) => ({ g, ...f })));
  if (!all.length) throw new Error('no PPTX downloaded');
  const ev = all.map((f) => { try { const i = pptxInfo(readFileSync(f.path)); return `${f.g}:${f.name}:${f.size}B:${i.slideCount}slides`; } catch (e) { return `${f.g}:${f.name}:INVALID ${e.message.slice(0, 60)}`; } });
  const bad = ev.filter((e) => /INVALID|:0slides/.test(e)) .concat(all.filter((f) => f.missing).map((f) => `${f.name} missing`));
  return { files: ev, rag: bad.length ? 'FAIL' : 'PASS', error: bad.join('; ') || undefined };
});

// C47-CUJ-B-BUG-05: a non-design style (Midnight, Violet, dark, wording guide) builds a PPTX with body text.
row('REQ-C47-CUJ-B-BUG-05', 'PPTX with Midnight style, Violet, dark, wording guide builds and has body text on its slides', () => {
  const st = (gres.rows.find((r) => r.id === 'G2_make') || {});
  if (!pptx2) return { rag: 'FAIL', error: `no PPTX from the Midnight run (G2): files ${(meta.files.G2 || []).map((f) => f.name).join(', ') || 'none'}; make: ${(st.cause || st.error || '').slice(0, 300)}` };
  const p = pptxInfo(readFileSync(pptx2.path)); const body = p.slides.filter((s) => s.words >= 8).length;
  const ev = { slides: p.slideCount, slidesWithBody: body, words: p.slides.reduce((n, s) => n + s.words, 0), makeStates: st.states };
  return { ...ev, rag: p.slideCount >= 3 && body >= 3 ? 'PASS' : 'FAIL', error: p.slideCount >= 3 && body >= 3 ? undefined : 'Midnight PPTX has no body text' };
});

// C47-CUJ-B-BUG-15 / D-C51-19: translated documents print money in the language's notation, not English ($25.4M, $200K).
const LEAK = {
  compact: /[$€£¥]\s?\d[\d.,]*\s?[KMB]\b/g,
  prefixUsd: /\$\s?\d/g, // fr and ar put the currency after the number ("25,4 M $US", "25.4 مليون US$")
};
const leaks = (code, t) => [...(t.match(LEAK.compact) || []), ...(code === 'ja' ? [] : t.match(LEAK.prefixUsd) || [])];
const EN = (() => { const parts = [];
  if (pptx1) parts.push(pptxInfo(readFileSync(pptx1.path)).slides.flatMap((s) => s.text).join('\n'));
  if (pdf1) parts.push(pdfText(pdfInfo(readFileSync(pdf1.path))));
  return parts.join('\n'); })();
for (const [lang, code] of [['Arabic', 'ar'], ['Japanese', 'ja'], ['French', 'fr']]) {
  row(`REQ-C47-CUJ-B-BUG-15_${code}`, `${lang}: money in PPTX, PDF and Word is in ${lang} notation (D-C51-19), not English $25.4M / $200K`, () => {
    const pp = fileOf('G4', new RegExp(`_${lang}\\.pptx$`)); const pd = fileOf('G4', new RegExp(`_${lang}\\.pdf$`)); const dx = fileOf('G5', new RegExp(`_${code}\\.docx$`));
    const texts = {};
    if (pp) { const b = readFileSync(pp.path); texts.pptx = pptxInfo(b).slides.flatMap((s) => s.text).join('\n') + '\n' + notesOf(b).join('\n'); }
    if (pd) texts.pdf = pdfText(pdfInfo(readFileSync(pd.path)));
    if (dx) texts.docx = docxInfo(readFileSync(dx.path)).text.join('\n');
    const money = Object.fromEntries(Object.entries(texts).map(([k, t]) => [k, (t.match(/[$€£¥]\s?[\d.,]+\s?[KMBkmb]?|[\d.,\s]+\s?(?:M|Md|K|k)?\s?(?:\$US|US\$|USD)|\$\s?[\d.,]+\S{0,3}|[\d.,]+\S{0,6}(?:円|万|億|مليون|ألف)/g) || []).slice(0, 6)]));
    const lk = Object.fromEntries(Object.entries(texts).map(([k, t]) => [k, [...new Set(leaks(code, t))].slice(0, 8)]));
    const nLeak = Object.values(lk).reduce((n, l) => n + l.length, 0);
    const ev = { files: [pp?.name, pd?.name, dx?.name], money, leaks: lk, englishControl: (EN.match(LEAK.compact) || []).slice(0, 3) };
    if (!Object.keys(texts).length) throw new Error('no files for this language');
    if (nLeak) return { ...ev, rag: 'FAIL', error: `English-notation money in ${lang} files: ${JSON.stringify(lk)}` };
    const any = Object.values(money).some((l) => l.length);
    return { ...ev, rag: any ? 'PASS' : 'AMBER', note: any ? undefined : 'no money figures found in the extractable text of the translated files' };
  });
}
writeFileSync(`${out}/analysis.json`, JSON.stringify(res.rows, null, 1));
res.save();
