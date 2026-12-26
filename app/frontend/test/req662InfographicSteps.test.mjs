// REQ-662 (Amr: "when I select info graphics, I have to click on the wizard three times to move"): with Infographic picked the Generate docs
// wizard moves one page per Next click: every page is distinct, no content-blocks or Excel-columns page, and the infographic picker shows on one page.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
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

// Loads docPages from a copy of the real docOptions.js with one planted change. The copy lives in a temp folder (nothing is written under src);
// its relative imports are pointed back at the real files.
const REAL = path.join(here, '../src/lib/docgen/docOptions.js');
const REAL_SRC = fs.readFileSync(REAL, 'utf8');
async function loadMutant(from, to, tag) {
  assert.ok(REAL_SRC.includes(from), `the mutation target is in docOptions.js: ${from}`);
  const abs = REAL_SRC.replace(from, to).replace(/from '(\.[^']+)'/g, (_, rel) => `from '${new URL(rel, `file://${REAL}`).href}'`);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req662-'));
  const file = path.join(dir, `${tag}.mjs`);
  fs.writeFileSync(file, abs);
  try { return await import(`file://${file}`); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}

test('REQ-662 must-fail: docPages of a mutated copy of docOptions.js (a content-blocks page for an infographic, a repeated layout page, a columns page without Excel) is caught by the same faults()', async () => {
  const kept = await loadMutant('options.kinds.includes(\'xlsx\') ? [\'columns\']', 'options.kinds.includes(\'xlsx\') ? [\'columns\']', 'same');
  assert.deepEqual(faults(kept.docPages({ ...kept.defaultDocOptions('English', 3), kinds: ['infographic'] })), [], 'an unmutated copy passes');
  const cases = [
    ["k === 'pptx' || k === 'pdf' || k === 'docx'", "k === 'pptx' || k === 'pdf' || k === 'docx' || k === 'infographic'", /include/],
    ["...lay, 'layout'", "...lay, ...lay, 'layout'", /repeats|picker/],
    ["options.kinds.includes('xlsx') ? ['columns']", "true ? ['columns']", /columns/],
  ];
  for (const [from, to, want] of cases) {
    const mod = await loadMutant(from, to, 'mut');
    const found = faults(mod.docPages({ ...mod.defaultDocOptions('English', 3), kinds: ['infographic'] }));
    assert.ok(found.some((f) => want.test(f)), `${from} -> ${to}: faults ${JSON.stringify(found)}`);
  }
});
test('REQ-662 must-fail: a repeated page (also a second picker page), an offered content-blocks page and an offered columns page are each caught', () => {
  const good = docPages(only(['infographic']));
  assert.ok(faults([...good.slice(0, 2), good[1], ...good.slice(2)]).length >= 2);
  assert.ok(faults(['documents', 'lay_infographic', 'layout', 'include', 'style', 'vibe', 'review']).some((f) => /include/.test(f)));
  assert.ok(faults(['documents', 'lay_infographic', 'layout', 'columns', 'style', 'vibe', 'review']).some((f) => /columns/.test(f)));
});
