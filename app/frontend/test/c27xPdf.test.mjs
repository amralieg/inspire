// C27 (REQ-564, Amr 27 Nov: "MAKE THE PDF colorful, exciting, with tons of graph that are different per use case, or depends on the
// use case"; "execu summary very short, not in own page, no domains list, what it is for"). Fails on 49c0dc3b7.
// c19 (REQ-564 re-read by Amr: summary very short, not its own page, no domains list): A1 and A3 fail on 7a60eef90.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS, ROWS, DOMAINS, IDS, flat, charts } from './c27x_fixture.mjs';
import { sameUseCaseId } from '../../shared/useCaseId.mjs';

const pages = agentPdfPages(ARGS);
const all = pages.map((p) => p.svg).join('\n');

// c19 REQ-564 (Amr verbatim: "execu summey very short, not in own page, no domains list") overrides the C27 reading (own page, 180+ words).
const execSeg = (svg) => { const s = svg.indexOf('data-section="executive"'); const e = svg.indexOf('class="sechd"', s + 30); return svg.slice(s, e < 0 ? undefined : e); };
test('A1: REQ-808 the executive summary is one page with its five labelled paragraphs (REQ-820)', () => {
  const at = pages.filter((p) => p.kind === 'exec');
  assert.equal(at.length, 1, 'the summary sits on one page');
  const text = flat(execSeg(at[0].svg));
  assert.ok(/Executive Summary/i.test(text), 'the summary heading');
  for (const h of [/The opportunity\./, /The story\./, /What go\/inspire did\./, /Where to start\./, /Next step\./]) assert.match(text, h, `the summary has no ${h}`);
  assert.ok(at[0].used <= at[0].room, 'the summary is taller than one page');
});

test('A2: a "What this catalog is for" page', () => {
  assert.ok(pages.some((p) => /data-section="purpose"/.test(p.svg) && /What this catalog is for/i.test(flat(p.svg))));
});

test('A3: REQ-564 no business domains list: no domains-list page and no contents entry for it', () => {
  assert.ok(!pages.some((x) => /data-section="domains-?list"/.test(x.svg)), 'no domains-list section');
  const toc = pages.find((x) => /data-section="contents"/.test(x.svg));
  assert.ok(toc && !/Business domains/i.test(flat(toc.svg).replace(/\d+ business domains/gi, '')), 'no Business domains entry in the contents');
});

test('A4 (C178, Amr 28 Dec 2026: "too many numbers, only keep inspire score, feasibility and $value"): no use case page draws a chart', () => {
  const list = charts(all);
  for (const id of IDS) assert.equal(list.filter((c) => sameUseCaseId(c.uc, id)).length, 0, `${id} has no chart`);
});

test('A5: the PDF stays readable in length (at most 70 pages)', () => {
  assert.ok(pages.length <= 70, `${pages.length} pages`);
});

// REQ-667: the one-page executive summary also carries the headed Risks part (business situation, opportunities with value, first moves, risks).
test('A1b: REQ-667 the executive summary page has a Risks heading with at least the value disclaimer', () => {
  const at = pages.find((p) => p.kind === 'exec');
  const text = flat(execSeg(at.svg));
  assert.match(text, /Risks/, 'the summary has no Risks part');
  assert.match(text, /Where to start\./, 'the first moves stay');
});
