// REQ-662 (Amr: "when I select info graphics, I have to click on the wizard three times to move"): with Infographic picked, each Next moves to a new page and the picker is on one page only.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { defaultDocOptions, docPages } from '../src/lib/docgen/docOptions.js';

const opts = (kinds) => ({ ...defaultDocOptions('English', 3), kinds, layout: 'each' });

test('REQ-662: only Infographic ticked: no content-blocks or Excel-columns page, no repeated page, at most 5 Next clicks to Review', () => {
  const pages = docPages(opts(['infographic']));
  assert.equal(pages.at(-1), 'review');
  assert.ok(!pages.includes('include') && !pages.includes('columns'), pages.join(' > '));
  assert.equal(new Set(pages).size, pages.length, 'no page twice');
  assert.ok(pages.length - 1 <= 5, `${pages.length - 1} clicks: ${pages.join(' > ')}`);
});

test('REQ-662 must-keep: PDF still gets its content-blocks page and Excel its columns page', () => {
  assert.ok(docPages(opts(['infographic', 'pdf'])).includes('include'));
  assert.ok(docPages(opts(['infographic', 'xlsx'])).includes('columns'));
});

test('REQ-662: the infographic orientation/style picker is mounted from exactly one page component', () => {
  const s = readFileSync(new URL('../src/components/GenerateDocsPages.jsx', import.meta.url), 'utf8');
  const uses = s.match(/<InfographicPicker\b/g) || [];
  assert.equal(uses.length, 1);
  assert.ok(docPages(opts(['infographic'])).includes('lay_infographic'), 'and that page is in the infographic path');
});
