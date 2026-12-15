// C72-INFOGRAPHIC-NOT-IN-DOCLIST (REQ-574): the per-use-case infographic is saved into docs_<id> and kept out of the overall rows (REQ-570), so the
// use case's own row of the Documents panel must list it by name. Fails before the fix (no useCaseDocFiles), passes after.
import test from 'node:test';
import assert from 'node:assert/strict';
import { overallDocsByFormat, useCaseDocFiles } from '../src/lib/artifactFiles.js';

const f = (name) => ({ name, path: `/r/docs_7/${name}` });
const FILES = [f('Acme_use_cases.xlsx'), f('AI3-U7 Cut cost_catalog_en.pdf'), f('AI3-U7 Cut cost_infograph_en.pdf'), f('AI3-U70 Other_infograph_en.pdf'), f('Acme_deck_AI3-U7.pptx'), f('Acme_infographic.pdf')];

test('the infographic of a use case is listed under that use case, and only that one', () => {
  assert.deepEqual(useCaseDocFiles(FILES, 'AI3-U7').map((x) => x.name).sort(), ['AI3-U7 Cut cost_catalog_en.pdf', 'AI3-U7 Cut cost_infograph_en.pdf', 'Acme_deck_AI3-U7.pptx']);
  assert.deepEqual(useCaseDocFiles(FILES, 'AI3-U70').map((x) => x.name), ['AI3-U70 Other_infograph_en.pdf']);
});

test('the overall rows still hide infographics (REQ-570)', () => {
  const names = overallDocsByFormat(FILES, ['AI3-U7', 'AI3-U70']).flatMap((x) => x.files.map((y) => y.name));
  assert.ok(!names.some((n) => /infograph|_deck_/.test(n)), names.join(','));
});
