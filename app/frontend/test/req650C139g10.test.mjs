// REQ-650: the value wizard chart area fills the dialog width (no empty right half). Row-named proof: a check over the real source, with a planted must-fail source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const real = readFileSync(new URL('../src/components/valueWizard/ValueCharts.jsx', import.meta.url), 'utf8');
// The problems a checker reports: no stretching grid, columns that do not share the width, a ramp line that does not span its card, or a fixed-pixel card.
const voids = (s) => [
  !/grid items-stretch/.test(s) && 'no stretching grid',
  !/minmax\(0, 1fr\)/.test(s) && 'columns do not share the width',
  !/className="h-8 w-full"/.test(s) && 'ramp line does not span its card',
  /<section[^>]*className=\{?[`"'][^`"']*\bw-\[\d+px\]/.test(s) && 'fixed-pixel card',
].filter(Boolean);

test('REQ-650 must-keep: the real chart area has no layout that leaves a void on the right', () => assert.deepEqual(voids(real), []));
test('REQ-650 must-fail: a fixed-width card, columns without a share, or a short ramp line are caught', () => {
  assert.deepEqual(voids(real.replace(/minmax\(0, 1fr\)/g, '320px')), ['columns do not share the width']);
  assert.deepEqual(voids(real.replace('className="h-8 w-full"', 'className="h-8 w-[300px]"')), ['ramp line does not span its card']);
  assert.ok(voids(real.replace(/<section key=\{kind\}([^>]*)className=\{`/, '<section key={kind}$1className={`w-[480px] ')).includes('fixed-pixel card'));
});
