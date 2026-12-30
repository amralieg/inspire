// REQ-657 static guard on the real source (no browser, no server). Each guard is a function of the source text; the
// must-keep case runs it on the real file, the must-fail case runs it on a planted mutation and requires it to reject.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8');
const business = read('components/results/ResultsBusiness.jsx');
const page = read('pages/ResultsPage.jsx');

// REQ-657: no "Suggested build order" on the Overview, the executive summary sits above the figure tiles, Download Excel is on the Use cases tab.
const overviewOk = (biz, pg) => !/build order/i.test(biz) && biz.indexOf('Executive summary') > -1 && biz.indexOf('Executive summary') < biz.indexOf('Figures of this run')
  && /Download Excel/.test(pg) && pg.indexOf('Download Excel') > pg.indexOf('Advanced');
test('REQ-657 must-keep: the real Overview has no build order, summary above figures, Excel on the Use cases tab', () => {
  assert.ok(overviewOk(business, page));
});
test('REQ-657 must-fail: a planted Suggested build order, figures above the summary, or Excel missing is rejected', () => {
  assert.ok(!overviewOk(`${business}\n<h3>Suggested build order</h3>`, page));
  assert.ok(!overviewOk(`aria-label="Figures of this run"\n${business}`, page));
  assert.ok(!overviewOk(business, page.replaceAll('Download Excel', 'Export')));
});

