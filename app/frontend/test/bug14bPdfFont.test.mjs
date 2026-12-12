// REQ-503 (BUG-14b): the PDF writer embeds a subset of a real Unicode font (Noto Sans, SIL OFL), not a Helvetica stub with a ToUnicode map.
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { pdfFromImages } from '../src/lib/docgen/pdfDoc.js';
import { loadFont } from '../src/lib/docgen/fontSubset.js';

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

// The same check for one script each: every letter used (above U+00FF) has a glyph outline in an embedded subset.
async function glyphsMissing(lines) {
  const objs = objects(await pdfFromImages([img], 1, [lines]));
  const used = new Set(); for (const l of lines) for (const c of l) if (c.codePointAt(0) > 0xFF) used.add(c);
  const seen = new Map();
  for (const o of Object.values(objs)) {
    if (!/\/Subtype \/Type0/.test(o.dict)) continue;
    const cid = objs[/\/DescendantFonts \[(\d+) 0 R\]/.exec(o.dict)[1]];
    const ttf = zlib.inflateSync(objs[/\/FontFile2 (\d+) 0 R/.exec(cid.dict)[1]].stream);
    const tu = objs[/\/ToUnicode (\d+) 0 R/.exec(o.dict)[1]].stream.toString('latin1');
    for (const [, id, u] of tu.matchAll(/<([0-9a-f]{4})> <([0-9a-f]{4})>/g)) seen.set(String.fromCharCode(parseInt(u, 16)), glyphLength(ttf, parseInt(id, 16)));
  }
  return { size: used.size, missing: [...used].filter((c) => !(seen.get(c) > 0)).map((c) => `U+${c.codePointAt(0).toString(16)}`) };
}
const SCRIPTS = {
  'Cyrillic (with Greek and Latin Extended)': ['Прогноз оттока клиентов: Привет, мир', 'Αναλυτική δεδομένων και πρόβλεψη', 'Żółć Łódź Ștefan Đorđe Ångström'],
  'Korean Hangul': ['고객 이탈 예측 대시보드', '한국어 데이터 분석 보고서 ㅋㅋ'],
  'Simplified Chinese': ['客户流失预测分析报告', '数据平台业务总结：销售额增长，风险控制'],
  'Devanagari': ['ग्राहक चर्न पूर्वानुमान', 'हिन्दी डेटा विश्लेषण रिपोर्ट'],
  'Tamil': ['வாடிக்கையாளர் இழப்பு கணிப்பு', 'தமிழ் தரவு பகுப்பாய்வு'],
};
for (const [name, lines] of Object.entries(SCRIPTS)) {
  test(`BUG-14b: ${name} text embeds a font subset with a glyph for every character used`, async () => {
    const { size, missing } = await glyphsMissing(lines);
    assert.ok(size >= 15);
    assert.deepEqual(missing, []);
  });
}

test('REQ-313: the PDF font fetch reports a failed font load', async () => {
  const { fetch: realFetch, process: realProcess } = globalThis;
  globalThis.fetch = async () => new Response('missing', { status: 404 });
  globalThis.process = undefined; // the browser path: fetch the font from the App's static route
  try {
    await assert.rejects(loadFont('NotoMissing.woff'), /could not load the font NotoMissing\.woff/);
  } finally { globalThis.fetch = realFetch; globalThis.process = realProcess; }
});

test('REQ-503: a transient font fetch failure is retried and a failed load is not cached', async () => {
  const { fetch: realFetch, process: realProcess } = globalThis;
  const fs = await import('node:fs/promises'); const { FONT_FILES } = await import('../src/lib/docgen/fonts/index.js');
  const file = FONT_FILES.at(-1)[0]; const bytes = await fs.readFile(new URL(`../src/lib/docgen/fonts/${file}`, import.meta.url));
  let calls = 0;
  globalThis.fetch = async () => { calls++; if (calls === 1) throw new TypeError('network'); if (calls === 2) return new Response('busy', { status: 503 }); return new Response(bytes, { status: 200 }); };
  globalThis.process = undefined;
  try {
    const font = await loadFont(file);
    assert.equal(calls, 3, 'two transient failures, then success');
    assert.ok(font.tables.cmap);
  } finally { globalThis.fetch = realFetch; globalThis.process = realProcess; }
  globalThis.process = undefined;
  let n = 0; globalThis.fetch = async () => { n++; return new Response('nope', { status: 404 }); };
  try {
    await assert.rejects(loadFont('NotoGone.woff'), /could not load the font/); assert.equal(n, 1, 'a 404 is not retried');
    await assert.rejects(loadFont('NotoGone.woff'), /could not load the font/); assert.equal(n, 2, 'a failed load is not cached');
  } finally { globalThis.fetch = realFetch; globalThis.process = realProcess; }
});
