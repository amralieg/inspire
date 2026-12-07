// REQ-594m: the Word cover, the SVG design footers and the PPTX value slide carry the three points in the one short line (valueDisclaimer.json "brief").
import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { DISCLAIMER } from '../src/lib/docgen/designs/core.js';
import { ARGS } from './c27x_fixture.mjs';
import text from '../../backend/lib/valueDisclaimer.json' with { type: 'json' };

const words = (s) => s.trim().split(/\s+/).length;

test('the brief names all three points in at most 25 words, and the designs use it as their one DISCLAIMER', () => {
  assert.ok(words(text.brief) <= 25);
  assert.match(text.brief, /not guaranteed/); assert.match(text.brief, /lower.*overlap/); assert.match(text.brief, /realised/);
  assert.equal(DISCLAIMER, text.brief);
});

test('the Word document prints the brief under its headline total', async () => {
  const m = buildDocModel({ ...ARGS, values: Object.fromEntries(ARGS.useCases.slice(0, 2).map((u) => [u.No, { amount: 500000, currency: 'USD', status: 'calculated', verb: 'CUT COST', story: '', factors: [] }])), options: defaultDocOptions('English') });
  const out = await buildDocx(m, resolveTheme('original', 'databricks', '', 'light'), { chartPng: async () => new Uint8Array() });
  const zip = await JSZip.loadAsync(out instanceof Uint8Array || Buffer.isBuffer(out) ? out : await out.arrayBuffer());
  const xml = await zip.file('word/document.xml').async('string');
  assert.ok(xml.replace(/<[^>]+>/g, '').includes(text.brief));
});
