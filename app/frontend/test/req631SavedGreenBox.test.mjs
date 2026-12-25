// REQ-631 (Amr "Red (value), Green (Discovery cost), Blue (score)"): every app site that shows the discovery cost wears the saved-green box
// from metricStyle, like the red value box beside it. Class-level check on the source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../src/components/${p}`, import.meta.url), 'utf8');

test('ConsultantSavedBox wears the saved-green box, not the neutral surface', () => {
  const line = read('ValueTotalsPanel.jsx').split('\n').find((l) => l.includes('data-consultant-saved=""') && l.includes('inline-flex'));
  assert.ok(line, 'box line found');
  assert.match(line, /metricStyle\('saved'\)\.box/);
  assert.doesNotMatch(line, /bg-surface/);
});

test('the run pane saved discovery cost sits in the saved-green box with green ink', () => {
  const src = read('RunPane.jsx');
  assert.match(src, /import \{ metricStyle \} from '\.\.\/lib\/metricStyle\.js';/);
  const fn = src.slice(src.indexOf('function SavedCost'), src.indexOf('function SavedCost') + 1400);
  assert.match(fn, /data-run-saved-cost="" data-metric="saved" className=\{`[^`]*metricStyle\('saved'\)\.box/);
  assert.match(fn, /text-success-fg/);
});
