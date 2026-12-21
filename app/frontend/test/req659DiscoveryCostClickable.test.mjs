// REQ-659 (Amr: "in review why discovery cost is not clicable"): the Discovery cost figure on Review is a button that opens its hours breakdown.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { bundle } from './req659to668Support.mjs';

const m = await bundle("import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import { ConsultantSavedBox, RunValueLine } from './src/components/ValueTotalsPanel.jsx'; import { consultantSaved, consultantCounts } from './src/lib/consultantSaved.js'; export { React, renderToStaticMarkup, ConsultantSavedBox, RunValueLine, consultantSaved, consultantCounts };");
const counts = m.consultantCounts({ useCases: 4, mvpsLive: 1, docs: 2 });
const got = m.consultantSaved(counts);

test('REQ-659: with the run counts the Discovery cost is a real button that opens the hours', () => {
  const html = m.renderToStaticMarkup(m.React.createElement(m.ConsultantSavedBox, { got, counts }));
  assert.match(html, /<button[^>]*data-consultant-open=""[^>]*aria-expanded="false"[^>]*aria-label="Discovery cost: show the hours"/);
  assert.ok(got.amount > 0, 'fixture has a cost to show');
});

test('REQ-659 must-keep: without counts the figure is plain text, no dead button', () => {
  const html = m.renderToStaticMarkup(m.React.createElement(m.ConsultantSavedBox, { got }));
  assert.doesNotMatch(html, /data-consultant-open/);
  assert.match(html, /Discovery effort saved/);
});

test('REQ-659: the Review run header (RunHeader) renders the Discovery cost as a button that toggles the hours', () => {
  const src = readFileSync(new URL('../src/components/results/RunHeader.jsx', import.meta.url), 'utf8');
  assert.match(src, /<button[^>]*data-consultant-open=""[^>]*aria-label="Discovery cost: show the hours" onClick=\{\(\) => setOpen\(!open\)\}/);
  assert.match(src, /\{open && <ConsultantHours counts=\{counts\}/);
});
