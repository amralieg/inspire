// C44 (REQ-820): "executive summary MUST fit in one page in PDF, or one slide in PPTX" (Word follows). A long portfolio (many use cases, long names, a long
// session summary, Arabic too) still gets a one-page PDF executive section, a one-slide PPTX summary with no text box over its edge, and a Word summary
// with no page break inside it that fits one page.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { buildAgentPptx } from '../src/lib/docgen/agentPptx.js';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { execSummaryParas } from '../src/lib/docgen/storyParts.js';

const LONG = 'a long measure of the quarterly forecast error across every region and every product family that the planning teams review each week';
const uc = (i) => ({
  No: `N${String(1 + (i % 6)).padStart(2, '0')}-U${String(i).padStart(2, '0')}`, Name: `Predict ${LONG} for the unit ${i}`, usecase: `Predict ${LONG} for the unit ${i}`,
  'Business Domain': `Business domain number ${i % 6} with a long name`, Subdomain: 'Demand', type: 'Opportunity', 'Analytics Technique': 'Forecasting',
  Statement: `Teams cannot see ${LONG} early enough, so every plan is late and costly to fix once the quarter has started. A second sentence adds more.`,
  Solution: 'A model scores it each day.', 'Business Value': 'Planners act sooner.', Beneficiary: 'Planning lead', Sponsor: 'Chief Operating Officer',
  'Tables Involved': `main.s${i % 4}.orders, main.s${i % 4}.customers`, Quality: 'Very High', 'Quality Score': 4.3, 'Inspire Score': 9 - (i % 7) * 0.4,
  Priority: 8.9, Value: 4.5, Feasibility: 4.2,
});
const useCases = Array.from({ length: 36 }, (_, i) => uc(i + 1));
const values = Object.fromEntries(useCases.map((u, i) => [u.No, { amount: 1000000 + i * 90000, currency: 'USD', status: 'estimated', verb: 'CUT COST', story: '', factors: [] }]));
const summary = Array.from({ length: 5 }, (_, i) => `Acme runs ${LONG} and faces rising costs in region ${i}. Margins move daily and the plans are late. Leaders want one clear next move. Teams ask for a first version soon.`);
const ARGS = { businessName: 'Acme Holdings with a Rather Long Company Name Group', useCases, values, summary, foundations: [], language: 'English', date: '2026-12-06' };
const ARABIC = { ...ARGS, language: 'Arabic', summary: Array.from({ length: 5 }, (_, i) => `تعمل الشركة في مناطق كثيرة وتواجه تكاليف متزايدة في المنطقة ${i}. تتغير الهوامش كل يوم والخطط متأخرة. يريد القادة خطوة واحدة واضحة. تطلب الفرق نسخة أولى قريبا. ${LONG}.`) };
const LABELS = ['The opportunity', 'The story', 'What go/inspire did', 'Where to start', 'Next step'];

test('REQ-820: the PDF executive summary is exactly one page for a long portfolio, English and Arabic', () => {
  for (const args of [ARGS, ARABIC]) {
    const pages = agentPdfPages(args); const exec = pages.filter((p) => p.kind === 'exec');
    assert.equal(exec.length, 1, `${args.language}: ${exec.length} executive pages`);
    assert.ok(exec[0].used <= exec[0].room, `${args.language}: used ${exec[0].used} of ${exec[0].room}`);
    if (args.language === 'English') for (const l of LABELS) assert.ok(exec[0].svg.includes(l), `${l} is on the page`);
    assert.ok(pages.findIndex((p) => p.kind === 'exec') >= 0 && !/Where to start\.? ?<\/strong>[^]*\.\.\./.test(exec[0].svg.replace(/<style[\s\S]*?<\/style>/, '')), 'no ellipsis');
  }
});

// An estimator that does not share the code's own wrap model: 0.58 em per character, 1.25 line height, the box's own insets.
const needed = (text, pt, boxIn) => Math.ceil((text.length * pt * 0.58) / ((boxIn - 0.08) * 72)) * pt * 1.25 / 72;
async function summaryShapes(args) {
  const zip = await JSZip.loadAsync(await buildAgentPptx(args));
  const slides = []; for (const f of Object.keys(zip.files).filter((x) => /^ppt\/slides\/slide\d+\.xml$/.test(x))) slides.push(await zip.file(f).async('string'));
  const mine = slides.filter((x) => /name="slide:summary"/.test(x));
  const sps = mine.length ? [...mine[0].matchAll(/<p:sp>[\s\S]*?<\/p:sp>/g)].map((x) => x[0]) : [];
  return { n: mine.length, sps };
}
test('REQ-820: the PPTX summary is one slide and no text box runs over its edge, English and Arabic', async () => {
  for (const args of [ARGS, ARABIC]) {
    const { n, sps } = await summaryShapes(args); assert.equal(n, 1, `${args.language}: summary slides`);
    let texts = 0;
    for (const sp of sps) {
      const text = [...sp.matchAll(/<a:p>[\s\S]*?<\/a:p>/g)].map((p) => [...p[0].matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((t) => t[1]).join('')).filter(Boolean);
      if (!text.length) continue;
      const sz = Math.min(...[...sp.matchAll(/sz="(\d+)"/g)].map((x) => x[1] / 100)); const [, x, y, cx, cy] = /<a:off x="(\d+)" y="(\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"/.exec(sp).map(Number);
      assert.ok(x + cx <= 12192000 && y + cy <= 6858000, 'the box is on the slide');
      if (text.join('').length < 120) continue; // the tiles and the title are short; the story box is the long one
      texts += 1; assert.ok(sz >= 14, `type ${sz} pt is under the 14 pt minimum`);
      const h = text.reduce((a, t) => a + needed(t, sz, cx / 914400) + 10 / 72, 0);
      assert.ok(h <= cy / 914400, `${args.language}: text needs ${h.toFixed(2)} in, the box has ${(cy / 914400).toFixed(2)} in`);
    }
    assert.ok(texts >= 1, 'the story box exists');
  }
});

test('REQ-820: the Word summary has no page break inside it and fits one page', async () => {
  const m = buildDocModel({ ...ARGS, options: defaultDocOptions('English') });
  const zip = await JSZip.loadAsync(await buildDocx(m, resolveTheme('original', 'databricks', '', 'light'), {}));
  const xml = await zip.file('word/document.xml').async('string');
  const paras = [...xml.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((x) => x[0]);
  const flat = (p) => [...p.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map((t) => t[1]).join('');
  const i = paras.findIndex((p) => /Heading1/.test(p) && /Executive summary/.test(flat(p)) && /pageBreakBefore/.test(p)); assert.ok(i >= 0, 'heading');
  const j = paras.findIndex((p, k) => k > i && /Heading1/.test(p)); const body = paras.slice(i + 1, j);
  assert.ok(!/w:type="page"|pageBreakBefore/.test(body.join('')), 'no page break inside');
  const text = body.map(flat).join(' ');
  for (const l of LABELS.slice(0, 3)) assert.ok(text.includes(l), l);
  const lines = body.reduce((a, p) => a + Math.ceil((flat(p).length * 11 * 0.58) / (9638 / 20)), 0);
  assert.ok(lines * 11 * 1.4 + body.length * 6 <= (16838 - 2268) / 20 - 60, `${lines} lines fit one page`);
});

test('REQ-820: a short portfolio keeps all five paragraphs, with the statements', () => {
  const p = execSummaryParas({ businessName: 'Acme', summary: ['Acme sells goods.'], useCases: [{ id: 'A', name: 'Alpha', domain: 'Ops', score: 9, statement: 'Alpha is a problem. More.', value: { amount: 10, currency: 'USD', text: '$10K' } }] });
  assert.equal(p.length, 5); assert.match(p[3], /Alpha is a problem\./);
});
