// C27 (REQ-564, Amr 27 Nov: "MAKE THE PDF colorful, exciting, with tons of graph that are different per use case, or depends on the
// use case"; "execu summary very short, not in own page, no domains list, what it is for"). Fails on 49c0dc3b7.
// c19 (REQ-564 re-read by Amr: summary very short, not its own page, no domains list): A1 and A3 fail on 7a60eef90.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS, ROWS, DOMAINS, IDS, flat, words, charts } from './c27x_fixture.mjs';
import { sameUseCaseId } from '../../shared/useCaseId.mjs';

const pages = agentPdfPages(ARGS);
const all = pages.map((p) => p.svg).join('\n');

// c19 REQ-564 (Amr verbatim: "execu summey very short, not in own page, no domains list") overrides the C27 reading (own page, 180+ words).
const execSeg = (svg) => { const s = svg.indexOf('data-section="executive"'); const e = svg.indexOf('class="sechd"', s + 30); return svg.slice(s, e < 0 ? undefined : e); };
const prose = (h) => h.replace(/<svg[\s\S]*?<\/svg>/g, ' ').replace(/<table[\s\S]*?<\/table>/g, ' ');
test('A1: REQ-564 the executive summary is very short (80 words or fewer) and is not on its own page', () => {
  const at = pages.filter((p) => /data-section="executive"/.test(p.svg));
  assert.equal(at.length, 1, 'the summary sits on one page');
  const svg = at[0].svg;
  assert.ok(/Executive Summary/i.test(flat(execSeg(svg))), 'the summary heading');
  const n = words(prose(execSeg(svg)));
  assert.ok(n <= 80, `summary words ${n} <= 80`);
  const others = [...svg.matchAll(/data-section="([^"]+)"/g)].map((x) => x[1]).filter((k) => k !== 'executive');
  assert.ok(others.length >= 1, 'another section shares the summary page');
});

test('A2: a "What this catalog is for" page', () => {
  assert.ok(pages.some((p) => /data-section="purpose"/.test(p.svg) && /What this catalog is for/i.test(flat(p.svg))));
});

test('A3: REQ-564 no business domains list: no domains-list page and no contents entry for it', () => {
  assert.ok(!pages.some((x) => /data-section="domains-?list"/.test(x.svg)), 'no domains-list section');
  const toc = pages.find((x) => /data-section="contents"/.test(x.svg));
  assert.ok(toc && !/Business domains/i.test(flat(toc.svg).replace(/\d+ business domains/gi, '')), 'no Business domains entry in the contents');
});

test('A4: every use case has at least 2 charts, the chart types depend on the use case, 6+ types in all', () => {
  const list = charts(all);
  const byUc = new Map(IDS.map((id) => [id, list.filter((c) => sameUseCaseId(c.uc, id)).map((c) => c.type)]));
  for (const [id, types] of byUc) assert.ok(types.length >= 2, `${id} has ${types.length} charts`);
  const first = new Map(IDS.map((id) => [id, byUc.get(id)[0]]));
  const tech = new Map(ROWS.map((r) => [String(r.No), String(r['Analytics Technique'])]));
  for (const a of IDS) for (const b of IDS) if (tech.get(a) === tech.get(b)) assert.equal(first.get(a), first.get(b), `${a} and ${b} share a technique`);
  assert.ok(new Set(first.values()).size >= 6, `lead chart types: ${[...new Set(first.values())]}`);
  assert.ok(new Set(list.map((c) => c.type)).size >= 8, `chart types overall: ${[...new Set(list.map((c) => c.type))]}`);
});

test('A5: the PDF stays readable in length (at most 70 pages)', () => {
  assert.ok(pages.length <= 70, `${pages.length} pages`);
});
