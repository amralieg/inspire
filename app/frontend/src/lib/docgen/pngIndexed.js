// C28 (REQ-566): pages are drawn at 200+ DPI, where a full-colour PNG is 0.4 to 2.5 MB a page and a JPEG blurs the text. A page of flat colours with
// anti-aliased text needs only a few distinct colours, so it is re-encoded as a 4-bit indexed PNG (text stays sharp, the file stays small).
// Pages with gradients or photos do not fit a small palette: indexedPng returns null for them and the caller keeps a JPEG.
import { unzlibSync } from 'fflate';
import pako from 'pako'; // transitive dep in the lockfile (fast-png); its deflate makes the page streams 2.9% smaller than fflate's at the same level

const SIG = [137, 80, 78, 71, 13, 10, 26, 10];
const concat = (cs) => { const o = new Uint8Array(cs.reduce((n, c) => n + c.length, 0)); let n = 0; for (const c of cs) { o.set(c, n); n += c.length; } return o; };
const u32 = (b, o) => ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0;

// An 8-bit RGB or RGBA PNG to { w, h, rgb } (alpha is composited over white).
export function decodePng(bytes) {
  if (SIG.some((v, i) => bytes[i] !== v)) throw new Error('Not a PNG.');
  let w = 0; let h = 0; let ch = 0; const idat = [];
  for (let o = 8; o < bytes.length;) {
    const len = u32(bytes, o); const type = String.fromCharCode(bytes[o + 4], bytes[o + 5], bytes[o + 6], bytes[o + 7]); const d = o + 8;
    if (type === 'IHDR') { w = u32(bytes, d); h = u32(bytes, d + 4); if (bytes[d + 8] !== 8 || ![2, 6].includes(bytes[d + 9]) || bytes[d + 12] !== 0) throw new Error('Only 8-bit RGB or RGBA PNGs.'); ch = bytes[d + 9] === 6 ? 4 : 3; }
    if (type === 'IDAT') idat.push(bytes.subarray(d, d + len));
    o = d + len + 4;
  }
  const raw = unzlibSync(idat.length === 1 ? idat[0] : concat(idat));
  const stride = w * ch; const px = new Uint8Array(stride * h);
  for (let y = 0; y < h; y++) { // one tight loop per filter type: the generic per-byte branch cost seconds a page on aarch64
    const f = raw[y * (stride + 1)]; const src = y * (stride + 1) + 1; const dst = y * stride; const up = dst - stride;
    if (f === 0 || (f === 2 && !y)) { px.set(raw.subarray(src, src + stride), dst); continue; }
    if (f === 2) { for (let i = 0; i < stride; i++) px[dst + i] = raw[src + i] + px[up + i]; continue; }
    if (f === 1) { for (let i = 0; i < stride; i++) px[dst + i] = raw[src + i] + (i >= ch ? px[dst + i - ch] : 0); continue; }
    for (let i = 0; i < stride; i++) {
      const a = i >= ch ? px[dst + i - ch] : 0; const b = y ? px[up + i] : 0; let p = (a + b) >> 1;
      if (f === 4) { const c = i >= ch && y ? px[up + i - ch] : 0; const pa = Math.abs(b - c); const pb = Math.abs(a - c); const pc = Math.abs(a + b - 2 * c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[dst + i] = raw[src + i] + p;
    }
  }
  if (ch === 3) return { w, h, rgb: px };
  const rgb = new Uint8Array(w * h * 3);
  for (let i = 0, j = 0; i < px.length; i += 4, j += 3) {
    const a = px[i + 3];
    if (a === 255) { rgb[j] = px[i]; rgb[j + 1] = px[i + 1]; rgb[j + 2] = px[i + 2]; } else for (let k = 0; k < 3; k++) rgb[j + k] = Math.round((px[i + k] * a + 255 * (255 - a)) / 255); // over white: a transparent pixel is (0,0,0,0), which would print black
  }
  return { w, h, rgb };
}

const crcTable = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc = (b) => { let c = 0xffffffff; for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => {
  const out = new Uint8Array(12 + data.length); const dv = new DataView(out.buffer);
  dv.setUint32(0, data.length); for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8); dv.setUint32(8 + data.length, crc(out.subarray(4, 8 + data.length))); return out;
};

// PNG row filters (1 byte per pixel unit for 4/8-bit): per row the one of None/Sub/Up/Paeth with the smallest sum of |signed byte|, so flat runs become zeros.
function filtered(raw, row, h, fl = [0, 1, 2, 4]) {
  const out = new Uint8Array(raw.length); const t = [0, 1, 2, 3, 4].map(() => new Uint8Array(row));
  for (let y = 0; y < h; y++) {
    const s = y * (row + 1) + 1; const u = s - row - 1; let best = 0; let bs = Infinity;
    for (const f of fl) {
      const r = t[f]; let sum = 0;
      for (let i = 0; i < row; i++) {
        const a = i ? raw[s + i - 1] : 0; const b = y ? raw[u + i] : 0; const c = i && y ? raw[u + i - 1] : 0; let p = 0;
        if (f === 1) p = a; else if (f === 2) p = b; else if (f === 4) { const pa = Math.abs(b - c); const pb = Math.abs(a - c); const pc = Math.abs(a + b - 2 * c); p = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
        const v = (raw[s + i] - p) & 255; r[i] = v; sum += v < 128 ? v : 256 - v;
      }
      if (sum < bs) { bs = sum; best = f; }
    }
    out[s - 1] = best; out.set(t[best], s);
  }
  return out;
}

// { w, h, rgb } to an indexed PNG with at most `max` colours, or null when more than `bad` of its pixels would move further than `far` (RGB distance)
// from their true colour, which is what gradients and photos do.
export function indexedPng({ w, h, rgb }, { max = 16, far = 28, bad = 0.02 } = {}) {
  const cnt = new Uint32Array(32768); const sr = new Float64Array(32768); const sg = new Float64Array(32768); const sb = new Float64Array(32768);
  const key = new Uint16Array(w * h);
  for (let i = 0, p = 0; p < key.length; p++, i += 3) {
    const k = ((rgb[i] >> 3) << 10) | ((rgb[i + 1] >> 3) << 5) | (rgb[i + 2] >> 3); key[p] = k;
    cnt[k]++; sr[k] += rgb[i]; sg[k] += rgb[i + 1]; sb[k] += rgb[i + 2];
  }
  const all = [];
  for (let k = 0; k < 32768; k++) if (cnt[k]) all.push({ k, n: cnt[k], c: [Math.round(sr[k] / cnt[k]), Math.round(sg[k] / cnt[k]), Math.round(sb[k] / cnt[k])] });
  all.sort((a, b) => b.n - a.n);
  // Palette: the most common colour, then again and again the colour that is worst served so far (count x squared distance), so a small accent
  // such as a dot or a pale caption keeps its own entry and the many soft anti-aliasing shades do not crowd it out.
  const d2 = (a, b) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
  const pal = [all[0]]; const near = all.map((e) => d2(e.c, all[0].c));
  while (pal.length < Math.min(max, all.length)) {
    let at = 0; let worst = -1; all.forEach((e, i) => { const v = e.n * near[i]; if (v > worst) { worst = v; at = i; } });
    if (worst <= 0) break;
    pal.push(all[at]); all.forEach((e, i) => { near[i] = Math.min(near[i], d2(e.c, all[at].c)); });
  }
  const map = new Uint8Array(32768);
  let off = 0;
  for (const e of all) { let best = 0; let bd = Infinity; pal.forEach((q, i) => { const d = (q.c[0] - e.c[0]) ** 2 + (q.c[1] - e.c[1]) ** 2 + (q.c[2] - e.c[2]) ** 2; if (d < bd) { bd = d; best = i; } }); map[e.k] = best; if (bd > far * far) off += e.n; }
  if (off > bad * w * h) return null;
  const bits = pal.length <= 16 ? 4 : 8; const row = bits === 4 ? Math.ceil(w / 2) : w;
  const raw = new Uint8Array((row + 1) * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = map[key[y * w + x]]; if (bits === 8) raw[y * (row + 1) + 1 + x] = v; else raw[y * (row + 1) + 1 + (x >> 1)] |= v << (x & 1 ? 0 : 4); }
  if (globalThis.EXP46) { const L = (n, r) => pako.deflate(r, { level: 8 }).length; const r8 = new Uint8Array((w + 1) * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) r8[y * (w + 1) + 1 + x] = map[key[y * w + x]];
    console.log('EXP46', w, h, bits, 'f0', L(0, raw), 'minsum', L(0, filtered(raw, row, h)), 'up', L(0, filtered(raw, row, h, [2])), 'sub', L(0, filtered(raw, row, h, [1])), 'paeth', L(0, filtered(raw, row, h, [4])), 'none+up', L(0, filtered(raw, row, h, [0, 2])), 'b8f0', L(0, r8), 'b8up', L(0, filtered(r8, w, h, [2])), 'b8sub', L(0, filtered(r8, w, h, [1])), 'b8min', L(0, filtered(r8, w, h))); }
  const ihdr = new Uint8Array(13); const dv = new DataView(ihdr.buffer); dv.setUint32(0, w); dv.setUint32(4, h); ihdr[8] = bits; ihdr[9] = 3;
  const plte = new Uint8Array(pal.length * 3); pal.forEach((q, i) => plte.set(q.c, i * 3));
  const parts = [Uint8Array.from(SIG), chunk('IHDR', ihdr), chunk('PLTE', plte), chunk('IDAT', pako.deflate(filtered(raw, row, h), { level: 8 })), chunk('IEND', new Uint8Array(0))];
  const out = new Uint8Array(parts.reduce((a, p) => a + p.length, 0)); let o = 0; for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

const unb64 = (t) => { const s = atob(t); const o = new Uint8Array(s.length); for (let i = 0; i < o.length; i++) o[i] = s.charCodeAt(i); return o; };
const b64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };

// One page drawn crisp and small: the sharp PNG when its colours fit a 16-colour palette, else a JPEG. rasterize is generateDocs.svgToPng.
export async function rasterPage(rasterize, svg, scale, jpeg = { quality: 0.5 }) {
  const png = await rasterize(svg, scale, { type: 'image/png' });
  try {
    const out = indexedPng(decodePng(unb64(png.dataUrl.split(',')[1])));
    if (out) return { dataUrl: `data:image/png;base64,${b64(out)}`, type: 'image/png', width: png.width, height: png.height };
  } catch { /* a PNG this reader does not know: keep the JPEG below */ }
  return rasterize(svg, scale, { type: 'image/jpeg', quality: jpeg.quality });
}
