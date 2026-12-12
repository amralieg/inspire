// REQ-C47-CUJ-B-BUG-13 (D06 Hebrew offered as a document language) is covered here.
// C47-CUJ-B-BUG-13 (REQ-503, D06): Hebrew is a document language.
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { DOCUMENT_LANGUAGE_CHOICES } from '../src/constants/documentLanguages.js';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions, planFiles } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { ARGS } from './c27x_fixture.mjs';

test('BUG-13: Hebrew is offered as a document language and its files carry the he code', () => {
  assert.ok(DOCUMENT_LANGUAGE_CHOICES.includes('Hebrew'), 'Hebrew in the wizard list');
  const files = planFiles({ ...defaultDocOptions('English'), languages: ['English', 'Hebrew'], layout: 'each', kinds: ['pptx'] }, ARGS.useCases);
  assert.ok(files.some((f) => f.language === 'Hebrew' && /_he\.pptx$/.test(f.name)), `a Hebrew file name: ${files.map((f) => f.name)}`);
});

const docx = async (language) => {
  const model = buildDocModel({ ...ARGS, language, options: defaultDocOptions(language) });
  const out = await buildDocx(model, resolveTheme('original', 'databricks', '', 'light'), {});
  const zip = await JSZip.loadAsync(out instanceof Uint8Array || Buffer.isBuffer(out) ? out : await out.arrayBuffer());
  return zip.file('word/document.xml').async('string');
};
test('BUG-13: a Hebrew Word file is right to left like Arabic', async () => {
  for (const l of ['Arabic', 'Hebrew']) assert.match(await docx(l), /<w:bidi\b/, `${l} paragraphs are bidi`);
});
