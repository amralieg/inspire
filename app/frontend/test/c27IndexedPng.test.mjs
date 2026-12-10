// RC7C-C-01: indexedPng packs 1, 2 or 4 bits a pixel by palette size; the packed PNG must decode back to the exact page colours.
import test from 'node:test';
import assert from 'node:assert/strict';
import { indexedPng } from '../src/lib/docgen/pngIndexed.js';
import { unzlibSync } from 'fflate';

const u32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
function readIndexed(png) {
  let ihdr; let plte; const idat = [];
  for (let o = 8; o < png.length;) { const len = u32(png, o); const t = String.fromCharCode(...png.subarray(o + 4, o + 8)); const d = o + 8;
    if (t === 'IHDR') ihdr = png.subarray(d, d + 13); if (t === 'PLTE') plte = png.subarray(d, d + len); if (t === 'IDAT') idat.push(png.subarray(d, d + len)); o = d + len + 4; }
  const w = u32(ihdr, 0); const h = u32(ihdr, 4); const bits = ihdr[8];
  const raw = unzlibSync(idat[0]); const row = Math.ceil((w * bits) / 8); const rgb = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const byte = raw[y * (row + 1) + 1 + Math.floor((x * bits) / 8)]; const v = (byte >> (8 - bits - ((x * bits) % 8))) & ((1 << bits) - 1);
    rgb.set(plte.subarray(v * 3, v * 3 + 3), (y * w + x) * 3);
  }
  return { bits, rgb, ncolors: plte.length / 3 };
}
// Odd width (13) so rows end mid-byte at every bit depth.
const page = (colors) => { const w = 13; const h = 9; const rgb = new Uint8Array(w * h * 3); for (let p = 0; p < w * h; p++) rgb.set(colors[(p * 7 + (p >> 3)) % colors.length], p * 3); return { w, h, rgb }; };
const COLORS = [[255, 255, 255], [0, 0, 0], [200, 30, 30], [30, 30, 200], [30, 200, 30], [200, 200, 30], [120, 120, 120], [255, 128, 0], [0, 128, 255]];
for (const [n, bits] of [[2, 1], [3, 2], [4, 2], [5, 4], [9, 4]]) {
  test(`indexedPng packs a ${n}-colour page at ${bits} bits and round-trips exactly`, () => {
    const src = page(COLORS.slice(0, n)); const out = indexedPng(src);
    assert.ok(out); const got = readIndexed(out);
    assert.equal(got.bits, bits); assert.deepEqual(Array.from(got.rgb), Array.from(src.rgb));
  });
}
