// REQ-662 (Amr: "when I select info graphics, I have to click on the wizard three times to move"): with Infographic picked the Generate docs
// wizard moves one page per Next click: every page is distinct, no content-blocks or Excel-columns page, and the infographic picker shows on one page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defaultDocOptions, docPages } from '../src/lib/docgen/docOptions.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const pagesSrc = fs.readFileSync(path.join(here, '../src/components/GenerateDocsPages.jsx'), 'utf8');

// Faults of a wizard page list for an infographic-only pick.
function faults(pages) {
  const out = [];
  if (new Set(pages).size !== pages.length) out.push(`a page repeats: ${pages.join(' > ')}`);
  for (const bad of ['include', 'columns']) if (pages.includes(bad)) out.push(`${bad} page is offered for an infographic`);
  if (pages.filter((p) => p === 'lay_infographic').length !== 1) out.push('the infographic picker page is not shown exactly once');
  if (pages.length > 6) out.push(`${pages.length} pages to click through`);
  return out;
}
const only = (kinds) => ({ ...defaultDocOptions('English', 3), kinds });

test('REQ-662 must-keep: infographic only is documents, picker, layout, style, vibe, review, each a new page', () => {
  assert.deepEqual(docPages(only(['infographic'])), ['documents', 'lay_infographic', 'layout', 'style', 'vibe', 'review']);
  assert.deepEqual(faults(docPages(only(['infographic']))), []);
  assert.deepEqual(faults(docPages({ ...only(['infographic', 'xlsx']) })).filter((f) => /include/.test(f)), []);
});

test('REQ-662 must-keep: the infographic picker is rendered by one step only (the per-type layout step), and the content-blocks page stays for PDF', () => {
  assert.equal((pagesSrc.match(/<InfographicPicker\b/g) || []).length, 1);
  assert.ok(docPages(only(['pdf'])).includes('include'));
});

test('REQ-662 must-fail: a repeated page (also a second picker page), an offered content-blocks page and an offered columns page are each caught', () => {
  const good = docPages(only(['infographic']));
  assert.ok(faults([...good.slice(0, 2), good[1], ...good.slice(2)]).length >= 2);
  assert.ok(faults(['documents', 'lay_infographic', 'layout', 'include', 'style', 'vibe', 'review']).some((f) => /include/.test(f)));
  assert.ok(faults(['documents', 'lay_infographic', 'layout', 'columns', 'style', 'vibe', 'review']).some((f) => /columns/.test(f)));
});
