import test from 'node:test';
import assert from 'node:assert/strict';
import JSZip from 'jszip';
import { logoPng } from '../src/lib/generateDocs.js';
import { buildDocx } from '../src/lib/docgen/docxDoc.js';
import { buildDocModel } from '../src/lib/docgen/docModel.js';
import { defaultDocOptions, VIBE_EXAMPLES } from '../src/lib/docgen/docOptions.js';
import { resolveTheme } from '../src/lib/docgen/docStyles.js';
import { ARGS } from './c27x_fixture.mjs';

const B64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';
const OTHER = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const LOGO = { name: 'brand.png', type: 'image/png', size: 70, dataUrl: `data:image/png;base64,${B64}` };

test('a PNG logo from the vibe step is embedded on the Word cover, with no browser canvas', async () => {
  const png = await logoPng(LOGO);
  assert.ok(png && png.bytes.length > 0, 'the logo is turned into PNG bytes');
  const m = { ...buildDocModel({ ...ARGS, options: defaultDocOptions('English') }), logo: { ...LOGO, png } };
  const zip = await JSZip.loadAsync(await buildDocx(m, resolveTheme('original', 'databricks', '', 'light'), { chartPng: async () => new Uint8Array(Buffer.from(OTHER, 'base64')) }));
  const want = Buffer.from(B64, 'base64');
  let found = false;
  for (const f of Object.keys(zip.files).filter((n) => /^word\/media\/.+\.png$/.test(n))) found ||= Buffer.from(await zip.file(f).async('uint8array')).equals(want);
  assert.ok(found, 'the logo bytes are in word/media');
});

test('the vibe step offers example texts', () => {
  assert.ok(VIBE_EXAMPLES.length >= 3 && VIBE_EXAMPLES.every((t) => typeof t === 'string' && t.length > 10));
});
