// REQ-564 (Amr 27 Nov): the PDF is colourful, with 2+ charts per use case whose types depend on the use case, a one-page executive summary,
// a "what this catalog is for" page and no domains list. The guard runs on the real agentPdfPages output.
// Must-keep: the real pages pass. Must-fail: planted copies (one use case stripped of its charts, a domains-list page added, every lead
// chart made the same type, a second summary page, the purpose page removed, a monochrome PDF) are each caught.
import test from 'node:test';
import assert from 'node:assert/strict';
import { agentPdfPages } from '../src/lib/docgen/agentPdf.js';
import { ARGS, IDS, flat, charts, fills } from './c27x_fixture.mjs';
import { sameUseCaseId } from '../../shared/useCaseId.mjs';

const pages = agentPdfPages(ARGS);

function guard(ps) {
  const all = ps.map((p) => p.svg).join('\n');
  assert.equal(ps.filter((p) => p.kind === 'exec').length, 1, 'summary is not exactly one page');
  assert.ok(ps.some((p) => /data-section="purpose"/.test(p.svg) && /What this catalog is for/i.test(flat(p.svg))), 'no purpose page');
  assert.ok(!ps.some((p) => /data-section="domains-?list"/.test(p.svg)), 'a domains list is back');
  const list = charts(all);
  const lead = new Set();
  for (const id of IDS) {
    const mine = list.filter((c) => sameUseCaseId(c.uc, id));
    assert.ok(mine.length >= 2, `${id} has ${mine.length} charts`);
    lead.add(mine[0].type);
  }
  assert.ok(lead.size >= 6, `only ${lead.size} lead chart types`);
  assert.ok(fills(all).size >= 8, `only ${fills(all).size} colours`);
}
const mapSvg = (fn) => pages.map((p) => ({ ...p, svg: fn(p.svg, p) }));

test('REQ-564 must-keep: the real PDF pages pass the colourful, per-use-case guard', () => guard(pages));

test('REQ-564 must-fail: a use case stripped of its charts is caught', () => {
  const id = IDS[0];
  const bad = mapSvg((s) => s.replace(/data-uc="([^"]+)"/g, (m, u) => (sameUseCaseId(u, id) ? 'data-uc="x"' : m)));
  assert.throws(() => guard(bad), /charts/);
});

test('REQ-564 must-fail: every lead chart the same type is caught', () => {
  const bad = mapSvg((s) => s.replace(/data-chart="[a-z0-9_-]+"/g, 'data-chart="bar"'));
  assert.throws(() => guard(bad), /lead chart types/);
});

test('REQ-564 must-fail: a planted domains-list page is caught', () => {
  const bad = [...pages, { kind: 'x', svg: '<svg data-section="domains-list"></svg>' }];
  assert.throws(() => guard(bad), /domains list/);
});

test('REQ-564 must-fail: a second summary page, or no purpose page, is caught', () => {
  const ex = pages.find((p) => p.kind === 'exec');
  assert.throws(() => guard([...pages, ex]), /one page/);
  assert.throws(() => guard(pages.filter((p) => !/data-section="purpose"/.test(p.svg))), /purpose/);
});

test('REQ-564 must-fail: a monochrome PDF is caught', () => {
  const bad = mapSvg((s) => s.replace(/#[0-9a-fA-F]{6}/g, '#444444'));
  assert.throws(() => guard(bad), /colours/);
});
