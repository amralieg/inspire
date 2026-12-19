// REQ-566: a PDF line must never be squeezed so far that its letters touch. The browser lays a line out in the display font; the PDF writes it in a standard
// font whose width differs. The horizontal scale (Tz) stays within 94..106 %; beyond that the font size changes instead, so the line keeps its width.
import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import { pdfFromVectorPages } from '../src/lib/docgen/pdfDoc.js';

const content = async (width, natural) => {
  const op = { t: 'text', x: 10, y: 50, size: 48, text: 'Strategic AI Use Cases', bold: true, italic: false, serif: true, color: { r: 1, g: 1, b: 1, a: 1 }, width, natural, spacing: 0 };
  const { bytes } = await pdfFromVectorPages([{ w: 794, h: 1123, ops: [op], links: [] }]);
  const raw = Buffer.from(bytes).toString('latin1'); let out = '';
  for (let at = raw.indexOf('stream\n'); at >= 0; at = raw.indexOf('stream\n', at + 7)) {
    const end = raw.indexOf('endstream', at);
    try { out += zlib.inflateSync(Buffer.from(raw.slice(at + 7, end), 'latin1')).toString('latin1'); } catch { /* not flate */ }
  }
  const m = out.match(/\/F\d+ ([\d.]+) Tf ([\d.]+) Tz/);
  return { size: +m[1], tz: +m[2] };
};

test('a line the standard font sets 25 % too wide is not squeezed to 75 %', async () => {
  const r = await content(300, 400);
  assert.ok(r.tz >= 94, `Tz ${r.tz}`);
  assert.ok(Math.abs(r.size * (r.tz / 100) * (400 / 48) - 300) < 2, 'the line keeps the browser width');
});
test('a line within 6 % keeps full size', async () => {
  const r = await content(380, 400);
  assert.equal(r.size, 48);
  assert.equal(r.tz, 95);
});
test('a line 30 % narrower is not stretched past 106 %', async () => {
  const r = await content(520, 400);
  assert.ok(r.tz <= 106, `Tz ${r.tz}`);
});
