import test from 'node:test';
import assert from 'node:assert/strict';
import { DOC_STYLES, resolveTheme } from '../src/lib/docgen/docStyles.js';
import { DESIGNS } from '../src/lib/docgen/designs/model.js';
import { drawInfographic } from '../src/lib/generateDocs.js';

const UC = { id: '1', name: 'Predict churn', domain: 'Sales', statement: 'Customers leave without warning.', solution: 'Score each account weekly.', businessValue: 'Keep revenue.', quality: 'High', score: 0.8 };
const offline = async () => { throw new Error('offline'); };
const pageFill = (svg) => svg.match(/<rect width="\d+" height="\d+" fill="(#[0-9A-Fa-f]{6})"/)[1].toUpperCase();

test('every style the picker offers is drawn by the infographic in that style, and the 4 designs paint their own page', async () => {
  const drawn = {};
  for (const s of DOC_STYLES) {
    const svg = await drawInfographic(UC, { options: { style: s.id, orientation: 'landscape' }, post: offline });
    drawn[s.id] = svg;
    const theme = resolveTheme(s.id);
    assert.equal(theme.id, s.id);
    assert.ok(svg.includes(theme.accents[0]), s.id);
    if (DESIGNS[s.id] && s.id !== 'original') assert.equal(pageFill(svg), theme.bg.toUpperCase(), s.id);
  }
  assert.equal(new Set(Object.values(drawn)).size, DOC_STYLES.length);
});

test('the picked design in Dark paints the dark page of that design', async () => {
  for (const id of Object.keys(DESIGNS)) {
    const svg = await drawInfographic(UC, { options: { style: id, theme: 'dark', orientation: 'landscape' }, post: offline });
    assert.equal(pageFill(svg), resolveTheme(id, 'databricks', '', 'dark').bg.toUpperCase(), id);
  }
});
