// REQ-503 (BUG-14b): the PDF writer embeds a subset of a real Unicode font (Noto Sans, SIL OFL), not a Helvetica stub with a ToUnicode map.
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { pdfFromImages } from '../src/lib/docgen/pdfDoc.js';

const LINES = ['Customer churn: مرحبا بالعالم', 'שלום עולם 2026', '顧客離反の予測 カタカナ。'];
const img = { dataUrl: 'data:image/jpeg;base64,/9j/4AAQ', type: 'image/jpeg', width: 800, height: 1000 };
const be16 = (b, o) => (b[o] << 8) | b[o + 1];
const be32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;

// The objects of the file by number: the dictionary text and the stream bytes.
function objects(bytes) {
  const s = Buffer.from(bytes).toString('latin1'); const out = {};
  for (const m of s.matchAll(/(\d+) 0 obj\n([\s\S]*?)\nendobj\n/g)) {
    const [, dict, stream] = /^([\s\S]*?)(?:\nstream\n([\s\S]*)\nendstream)?$/.exec(m[2]);
    out[m[1]] = { dict, stream: stream === undefined ? null : Buffer.from(stream, 'latin1') };
  }
  return out;
}
const glyphLength = (ttf, gid) => {
  const n = be16(ttf, 4); const t = {};
  for (let i = 0; i < n; i++) t[String.fromCharCode(...ttf.subarray(12 + 16 * i, 16 + 16 * i))] = be32(ttf, 12 + 16 * i + 8);
  const long = be16(ttf, t.head + 50) === 1; const at = (g) => (long ? be32(ttf, t.loca + 4 * g) : be16(ttf, t.loca + 2 * g) * 2);
  return gid < be16(ttf, t.maxp + 4) ? at(gid + 1) - at(gid) : -1;
};

test('BUG-14b: a PDF with Arabic, Hebrew and CJK text embeds a real font subset with glyphs for every character used', async () => {
  const objs = objects(await pdfFromImages([img], 1, [LINES]));
  const used = new Set(); for (const l of LINES) for (const c of l) if (c.codePointAt(0) > 0xFF) used.add(c);
  const seen = new Map(); // letter -> glyph length in the font that maps it
  for (const o of Object.values(objs)) {
    if (!/\/Subtype \/Type0/.test(o.dict)) continue;
    const cid = objs[/\/DescendantFonts \[(\d+) 0 R\]/.exec(o.dict)[1]];
    assert.match(cid.dict, /\/Subtype \/CIDFontType2/);
    const file = /\/FontFile2 (\d+) 0 R/.exec(cid.dict);
    assert.ok(file, 'every font carries a FontFile2');
    const ttf = zlib.inflateSync(objs[file[1]].stream);
    const tu = objs[/\/ToUnicode (\d+) 0 R/.exec(o.dict)[1]].stream.toString('latin1');
    for (const [, id, u] of tu.matchAll(/<([0-9a-f]{4})> <([0-9a-f]{4})>/g)) seen.set(String.fromCharCode(parseInt(u, 16)), glyphLength(ttf, parseInt(id, 16)));
  }
  assert.ok(used.size >= 20);
  for (const c of used) assert.ok(seen.get(c) > 0, `U+${c.codePointAt(0).toString(16)} has a glyph outline in an embedded font`);
});

test('BUG-14b: an English PDF writes no extra font objects', async () => {
  const objs = objects(await pdfFromImages([img], 1, [['Customer churn']]));
  assert.equal(Object.values(objs).filter((o) => /\/Type0|\/FontFile2/.test(o.dict)).length, 0);
});
