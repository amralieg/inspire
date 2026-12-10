// REQ-503 (BUG-14b): a real Unicode font in the PDF. loadFonts() reads the Noto Sans woff files (fonts/index.js) the letters need; subsetFont() cuts one down
// to the glyphs the document uses, as a TrueType file for a CIDFontType2 (CID = glyph id of the subset).
import { FONT_FILES } from './fonts/index.js';
import { responseError } from '../apiClient.js';

const be16 = (b, o) => (b[o] << 8) | b[o + 1];
const be32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;
const put32 = (b, o, v) => { b[o] = v >>> 24; b[o + 1] = (v >>> 16) & 255; b[o + 2] = (v >>> 8) & 255; b[o + 3] = v & 255; };
const tag = (b, o) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);

const rangesOf = (s) => s.split(',').map((p) => { const [a, b = a] = p.trim().slice(2).split('-'); return [parseInt(a, 16), parseInt(b, 16)]; });
const FILES = FONT_FILES.map(([file, r]) => ({ file, ranges: rangesOf(r) }));
export const fontFileFor = (cp) => FILES.find((f) => f.ranges.some(([a, b]) => cp >= a && cp <= b))?.file;

const inflate = async (b) => new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
async function fileBytes(file) {
  // A build ships no fonts (the App zip stays under 10 MB): the installer copies them from the assets into the App's frontend/dist/fonts, which the App serves as static files. The path is a variable so the bundler does not copy the files into dist.
  const rel = `./fonts/${file}`;
  const url = import.meta.env?.PROD ? `/fonts/${file}` : new URL(rel, import.meta.url);
  if (typeof process !== 'undefined' && process.versions?.node) return new Uint8Array(await (await import(/* @vite-ignore */ 'node:fs/promises')).readFile(url));
  let resp;
  for (let tries = 1; ; tries++) { // a transient failure (network error, 429, 5xx) is retried; a 4xx is final
    try { resp = await fetch(url); } catch (e) { if (tries >= 3) throw e; resp = null; }
    if (resp?.ok || (resp && resp.status < 500 && resp.status !== 429) || tries >= 3) break;
    await new Promise((r) => setTimeout(r, 200 * tries));
  }
  if (!resp.ok) throw new Error(`The PDF export could not load the font ${file} (${(await responseError(resp, { raise: false })).message}).`);
  return new Uint8Array(await resp.arrayBuffer());
}

// A woff file's tables by tag.
async function readWoff(b) {
  const tables = {};
  for (let i = 0, n = be16(b, 12); i < n; i++) {
    const o = 44 + 20 * i; const off = be32(b, o + 4); const comp = be32(b, o + 8); const orig = be32(b, o + 12);
    const raw = b.subarray(off, off + comp);
    tables[tag(b, o)] = comp < orig ? await inflate(raw) : raw;
  }
  return tables;
}

// The code point to glyph id function of a cmap table (formats 4 and 12).
function cmapOf(t) {
  const maps = [];
  for (let i = 0, n = be16(t, 2); i < n; i++) maps.push({ plat: be16(t, 4 + 8 * i), enc: be16(t, 6 + 8 * i), off: be32(t, 8 + 8 * i) });
  const pick = maps.find((m) => be16(t, m.off) === 12) || maps.find((m) => be16(t, m.off) === 4);
  if (!pick) return () => 0;
  const o = pick.off;
  if (be16(t, o) === 12) {
    return (cp) => {
      for (let g = 0, n = be32(t, o + 12); g < n; g++) { const s = be32(t, o + 16 + 12 * g); const e = be32(t, o + 20 + 12 * g); if (cp >= s && cp <= e) return be32(t, o + 24 + 12 * g) + cp - s; }
      return 0;
    };
  }
  const seg = be16(t, o + 6) / 2; const end = o + 14; const start = end + 2 * seg + 2; const delta = start + 2 * seg; const range = delta + 2 * seg;
  return (cp) => {
    if (cp > 0xFFFF) return 0;
    for (let s = 0; s < seg; s++) {
      if (cp > be16(t, end + 2 * s)) continue;
      if (cp < be16(t, start + 2 * s)) return 0;
      const ro = be16(t, range + 2 * s);
      if (!ro) return (cp + be16(t, delta + 2 * s)) & 0xFFFF;
      const g = be16(t, range + 2 * s + ro + 2 * (cp - be16(t, start + 2 * s)));
      return g ? (g + be16(t, delta + 2 * s)) & 0xFFFF : 0;
    }
    return 0;
  };
}

const cache = new Map();
// The font of a woff file: { tables, glyph(cp) } (cached).
export async function loadFont(file) {
  if (!cache.has(file)) cache.set(file, fileBytes(file).then(readWoff).then((tables) => ({ tables, glyph: cmapOf(tables.cmap) })).catch((e) => { cache.delete(file); throw e; })); // a failed load is not cached
  return cache.get(file);
}

// The subset of font holding glyphs gids: { bytes, ids (old gid to new), widths (per new gid, in 1/1000 em), name }. Glyph 0 stays; composite parts are kept.
export function subsetFont(font, gids) {
  const { head, hhea, maxp, hmtx, loca, glyf } = font.tables;
  const long = be16(head, 50) === 1; const total = be16(maxp, 4);
  const at = (g) => (long ? be32(loca, 4 * g) : be16(loca, 2 * g) * 2);
  const keep = new Set([0]); const todo = [...gids];
  while (todo.length) {
    const g = todo.pop(); if (keep.has(g) && g) continue; keep.add(g);
    let o = at(g); if (at(g + 1) - o < 10 || be16(glyf, o) < 0x8000) continue; // simple glyph (numberOfContours >= 0)
    for (o += 10; ;) {
      const flags = be16(glyf, o); todo.push(be16(glyf, o + 2));
      o += 4 + (flags & 1 ? 4 : 2) + (flags & 8 ? 2 : flags & 0x40 ? 4 : flags & 0x80 ? 8 : 0);
      if (!(flags & 0x20)) break;
    }
  }
  const order = [...keep].filter((g) => g < total).sort((a, b) => a - b); const ids = new Map(order.map((g, i) => [g, i]));
  const parts = []; const offs = [0]; const hm = new Uint8Array(4 * order.length); const widths = []; let len = 0;
  const nh = be16(hhea, 34); const upm = be16(head, 18);
  order.forEach((g, i) => {
    const s = at(g); const e = at(g + 1); const gl = glyf.slice(s, e);
    if (gl.length >= 10 && be16(gl, 0) >= 0x8000) for (let o = 10; ;) { const f = be16(gl, o); const n = ids.get(be16(gl, o + 2)); gl[o + 2] = n >> 8; gl[o + 3] = n & 255; o += 4 + (f & 1 ? 4 : 2) + (f & 8 ? 2 : f & 0x40 ? 4 : f & 0x80 ? 8 : 0); if (!(f & 0x20)) break; }
    const pad = new Uint8Array((gl.length + 3) & ~3); pad.set(gl); parts.push(pad); len += pad.length; offs.push(len);
    const m = Math.min(g, nh - 1); hm.set(hmtx.subarray(4 * m, 4 * m + 2), 4 * i); hm.set(g < nh ? hmtx.subarray(4 * g + 2, 4 * g + 4) : [0, 0], 4 * i + 2);
    widths.push(Math.round((be16(hm, 4 * i) * 1000) / upm));
  });
  const glyfOut = new Uint8Array(len); let p = 0; for (const x of parts) { glyfOut.set(x, p); p += x.length; }
  const locaOut = new Uint8Array(4 * offs.length); offs.forEach((v, i) => put32(locaOut, 4 * i, v));
  const headOut = head.slice(); headOut[50] = 0; headOut[51] = 1; put32(headOut, 8, 0);
  const hheaOut = hhea.slice(); hheaOut[34] = order.length >> 8; hheaOut[35] = order.length & 255;
  const maxpOut = maxp.slice(); maxpOut[4] = order.length >> 8; maxpOut[5] = order.length & 255;
  const out = { head: headOut, hhea: hheaOut, maxp: maxpOut, hmtx: hm, loca: locaOut, glyf: glyfOut };
  for (const t of ['cvt ', 'fpgm', 'prep']) if (font.tables[t]) out[t] = font.tables[t];
  const names = Object.keys(out).sort(); let size = 12 + 16 * names.length; const pos = {};
  for (const n of names) { pos[n] = size; size += (out[n].length + 3) & ~3; }
  const bytes = new Uint8Array(size); put32(bytes, 0, 0x00010000); bytes[5] = names.length;
  names.forEach((n, i) => {
    const d = 12 + 16 * i; for (let k = 0; k < 4; k++) bytes[d + k] = n.charCodeAt(k);
    let sum = 0; const t = new Uint8Array((out[n].length + 3) & ~3); t.set(out[n]); for (let k = 0; k < t.length; k += 4) sum = (sum + be32(t, k)) >>> 0;
    put32(bytes, d + 4, sum); put32(bytes, d + 8, pos[n]); put32(bytes, d + 12, out[n].length); bytes.set(t, pos[n]);
  });
  return { bytes, ids, widths, bbox: [be16(head, 36), be16(head, 38), be16(head, 40), be16(head, 42)].map((v) => Math.round(((v << 16) >> 16) * 1000 / upm)) };
}
