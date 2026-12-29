import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bundle } from './req659to668Support.mjs';

const m = await bundle("import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import { RunValueLine } from './src/components/ValueTotalsPanel.jsx'; import { consultantSaved, consultantCounts } from './src/lib/consultantSaved.js'; import { runFiguresOf } from './src/lib/reviewFigures.js'; export { React, renderToStaticMarkup, RunValueLine, consultantSaved, consultantCounts, runFiguresOf };");

const VALUE = { totals: [{ unit: 'USD', amount: 1200000 }], n: 3, n_calculated: 3, n_estimated: 0, n_mvps: 0, n_docs: 1 };
const html = (props) => m.renderToStaticMarkup(m.React.createElement(m.RunValueLine, { value: VALUE, ...props }));

test('REQ-609: the all-runs consultant box counts the run\'s use cases (32 x 6 h + 0 MVPs + 1 doc x 16 h = 208 h), not the value count', () => {
  const got = m.consultantSaved(m.consultantCounts({ useCases: 32, mvpsLive: 0, docs: 1 }));
  assert.equal(got.hours, 208);
  assert.match(html({ useCases: 32 }), /208 h/);
  assert.doesNotMatch(html({ useCases: 32 }), /34 h/, 'not 3 x 6 + 16');
  assert.match(html({}), /34 h/, 'without the run figures it falls back to the value count');
});

test('REQ-609: the Results page feeds each run row the run\'s use case figure from runFiguresOf', () => {
  const portfolio = { sessions: { s1: { use_cases: 32, domains: 4 } } };
  assert.equal(m.runFiguresOf({ session_id: 's1' }, portfolio).use_cases, 32);
  const src = readFileSync(new URL('../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  assert.match(src, /<RunValueLine value=\{runValueOf\(s\.session_id\)\} useCases=\{runFiguresOf\(s, portfolio\)\?\.use_cases\}/);
});
