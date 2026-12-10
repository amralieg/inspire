'use strict';
// REQ-503 (BUG-14b): the PDF fonts are not in the App zip; the App serves them from the assets folder (or the source checkout).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { readPdfFont } = require('../lib/pdfFonts');

test('a font name that is not a Noto Sans woff is refused before any read', async () => {
  let asked = 0;
  const exportFile = async () => { asked++; return Buffer.from('x'); };
  for (const bad of ['../server.js', 'a/b.woff', 'noto-sans-jp-1-400-normal.woff2', 'arial.woff', '']) {
    assert.equal(await readPdfFont(bad, { assetsPath: '/Workspace/Shared/a', exportFile, srcDir: '/nonexistent' }), null, bad);
  }
  assert.equal(asked, 0);
});

test('a font comes from the source folder when it holds it, else from the assets folder the installer filled', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pdffonts-'));
  fs.writeFileSync(path.join(dir, 'noto-sans-latin-400-normal.woff'), 'local');
  assert.equal((await readPdfFont('noto-sans-latin-400-normal.woff', { srcDir: dir })).toString(), 'local');
  const paths = [];
  const exportFile = async (p) => { paths.push(p); return Buffer.from('remote'); };
  const got = await readPdfFont('noto-sans-kr-1-400-normal.woff', { assetsPath: '/Workspace/Shared/inspire-ai/assets/v1/', srcDir: dir, exportFile });
  assert.equal(got.toString(), 'remote');
  assert.deepEqual(paths, ['/Shared/inspire-ai/assets/v1/fonts/noto-sans-kr-1-400-normal.woff']);
  assert.equal(await readPdfFont('noto-sans-sc-2-400-normal.woff', { srcDir: dir }), null, 'no assets folder, no font');
});
