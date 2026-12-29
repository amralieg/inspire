import { readFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';
import { a, blocked, checks, settle, APP } from './batchlib.mjs';
import { verdict, docNames, downloadDoc, zipList } from './nw7lib.mjs';

export class Blocked extends Error {}
export const need = (ok, why) => { if (!ok) throw new Blocked(why); };
const un = (s) => String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'").replace(/&amp;/g, '&');
export const norm = (s) => String(s).replace(/\s+/g, ' ').trim();
export const nWords = (s) => norm(s).split(' ').filter(Boolean).length;
export const unzipText = (p, f) => { try { return execFileSync('python3', ['-I', '-c', 'import sys,zipfile\nz=zipfile.ZipFile(sys.argv[1])\nsys.stdout.write(z.read(sys.argv[2]).decode("utf8","ignore"))', p, f], { maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }).toString('utf8'); } catch { return ''; } };
export const ext = (n) => (/\.([a-z0-9]+)$/i.exec(n) || [])[1]?.toLowerCase() || '';
export const stem = (n) => n.replace(/\.[a-z0-9]+$/i, '').replace(/_infograph(ic)?$/i, '');

let pdfjsLib;
const pdfjsModule = async () => (pdfjsLib ??= await import(pathToFileURL(fileURLToPath(new URL('../../frontend/node_modules/pdfjs-dist/legacy/build/pdf.mjs', import.meta.url))).href).catch(() => null));
export async function pdfPages(p) {
  await pdfjsModule();
  need(pdfjsLib, 'pdfjs-dist is not installed (npm ci in app/frontend), so the PDF cannot be parsed');
  const task = pdfjsLib.getDocument({ data: new Uint8Array(readFileSync(p)), useSystemFonts: false, verbosity: 0 }); const doc = await task.promise;
  const pages = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pg = await doc.getPage(n); const { width: w, height: h } = pg.getViewport({ scale: 1 }); const words = [];
    for (const it of (await pg.getTextContent()).items) {
      const str = it.str || ''; if (!str.trim()) continue;
      const cw = it.width / str.length; const y1 = h - it.transform[5]; const y0 = y1 - (it.height || Math.hypot(it.transform[2], it.transform[3]));
      for (const m of str.matchAll(/\S+/g)) words.push({ x0: it.transform[4] + m.index * cw, y0, x1: it.transform[4] + (m.index + m[0].length) * cw, y1, t: m[0] });
    }
    pages.push({ w, h, words, text: words.map((x) => x.t).join(' ') });
  }
  await task.destroy();
  return pages;
}
export async function pdfRaster(p, n, dpi = 72) {
  need(await pdfjsModule(), 'pdfjs-dist is not installed (npm ci in app/frontend), so the PDF pages cannot be rendered');
  const { createCanvas } = await import(pathToFileURL(fileURLToPath(new URL('../../frontend/node_modules/@napi-rs/canvas/index.js', import.meta.url))).href).then((m) => m.default || m).catch(() => ({}));
  need(createCanvas, '@napi-rs/canvas is not installed (npm ci in app/frontend), so the PDF pages cannot be rendered');
  const task = pdfjsLib.getDocument({ data: new Uint8Array(readFileSync(p)), useSystemFonts: false, verbosity: 0 });
  const pg = await (await task.promise).getPage(n); const vp = pg.getViewport({ scale: dpi / 72 });
  const w = Math.ceil(vp.width); const h = Math.ceil(vp.height); const cv = createCanvas(w, h); const ctx = cv.getContext('2d');
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  await pg.render({ canvasContext: ctx, canvas: cv, viewport: vp }).promise;
  const rgba = ctx.getImageData(0, 0, w, h).data; const px = Buffer.alloc(w * h * 3);
  for (let i = 0, j = 0; i < rgba.length; i += 4) { px[j++] = rgba[i]; px[j++] = rgba[i + 1]; px[j++] = rgba[i + 2]; }
  await task.destroy();
  return { w, h, px };
}
export const pixel = (img, x, y) => { const o = (y * img.w + x) * 3; return [img.px[o], img.px[o + 1], img.px[o + 2]]; };
export const isInk = ([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) > 60;
export const isDark = ([r, g, b]) => (r + g + b) / 3 < 110;
export function solidBlock(img, box, test, bw, bh) {
  const x0 = Math.max(0, Math.floor(box.x0)); const x1 = Math.min(img.w, Math.ceil(box.x1)); const y0 = Math.max(0, Math.floor(box.y0)); const y1 = Math.min(img.h, Math.ceil(box.y1));
  const run = new Array(x1 - x0).fill(0);
  for (let y = y0; y < y1; y++) { for (let x = x0; x < x1; x++) { const k = x - x0; let n = 0; for (; n < bh && y - n >= y0 && test(pixel(img, x, y - n)); n++); run[k] = n; }
    let w = 0; for (let k = 0; k < run.length; k++) { w = run[k] >= bh ? w + 1 : 0; if (w >= bw) return true; } }
  return false;
}
export const countPixels = (img, box, test) => { let n = 0; for (let y = Math.max(0, Math.floor(box.y0)); y < Math.min(img.h, Math.ceil(box.y1)); y++) for (let x = Math.max(0, Math.floor(box.x0)); x < Math.min(img.w, Math.ceil(box.x1)); x++) if (test(pixel(img, x, y))) n++; return n; };

export function pptxSlides(p) {
  const files = zipList(p); const num = (f) => +/(\d+)\.xml$/.exec(f)[1];
  const pres = unzipText(p, 'ppt/presentation.xml'); const sz = /<p:sldSz cx="(\d+)" cy="(\d+)"/.exec(pres);
  const slides = files.filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort((x, y) => num(x) - num(y)).map((f) => {
    const xml = unzipText(p, f);
    const boxes = [...xml.matchAll(/<a:off x="(-?\d+)" y="(-?\d+)"\/><a:ext cx="(\d+)" cy="(\d+)"\/>/g)].map((m) => ({ x: +m[1], y: +m[2], cx: +m[3], cy: +m[4] }));
    return { file: f, marker: un(/<p:cNvPr [^>]*name="(slide:[^"]*)"/.exec(xml)?.[1] || ''), text: [...xml.matchAll(/<a:t>([^<]*)<\/a:t>/g)].map((m) => un(m[1])).join('\n'), pics: (xml.match(/<p:pic>/g) || []).length,
      picNames: [...xml.matchAll(/<p:pic>[\s\S]*?<p:cNvPr [^>]*name="([^"]*)"/g)].map((m) => un(m[1])), sizes: [...xml.matchAll(/<a:rPr[^>]*\ssz="(\d+)"/g)].map((m) => +m[1]), boxes, charts: (xml.match(/<c:chart /g) || []).length };
  });
  return { slides, w: sz ? +sz[1] : 0, h: sz ? +sz[2] : 0, media: files.filter((f) => /^ppt\/media\//.test(f)) };
}

const BUILTIN_FMT = { 1: '0', 2: '0.00', 3: '#,##0', 4: '#,##0.00', 9: '0%', 10: '0.00%' };
const colIdx = (ref) => [.../^[A-Z]+/.exec(ref)[0]].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
export function xlsxSheets(p) {
  const wb = unzipText(p, 'xl/workbook.xml'); const rels = unzipText(p, 'xl/_rels/workbook.xml.rels');
  const sst = [...unzipText(p, 'xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map((m) => un([...m[1].matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((t) => t[1]).join('')));
  const styles = unzipText(p, 'xl/styles.xml'); const custom = Object.fromEntries([...styles.matchAll(/<numFmt numFmtId="(\d+)" formatCode="([^"]*)"/g)].map((m) => [m[1], un(m[2])]));
  const xfs = [...(/<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1] || '').matchAll(/<xf [^>]*?numFmtId="(\d+)"/g)].map((m) => custom[m[1]] || BUILTIN_FMT[m[1]] || '');
  return [...wb.matchAll(/<sheet [^>]*name="([^"]*)"[^>]*r:id="([^"]*)"/g)].map(([, name, rid]) => {
    const target = new RegExp(`<Relationship [^>]*Id="${rid}"[^>]*Target="([^"]*)"|<Relationship [^>]*Target="([^"]*)"[^>]*Id="${rid}"`).exec(rels); const t = (target?.[1] || target?.[2] || '').replace(/^\/?(xl\/)?/, '');
    const xml = unzipText(p, `xl/${t}`); const rows = new Map();
    for (const m of xml.matchAll(/<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = m[3]; const inner = m[4] || ''; const type = /\st="(\w+)"/.exec(attrs)?.[1] || 'n'; const s = +(/\ss="(\d+)"/.exec(attrs)?.[1] || 0); const raw = /<v>([^<]*)<\/v>/.exec(inner)?.[1];
      const v = type === 's' ? sst[+raw] : type === 'inlineStr' ? un([...inner.matchAll(/<t[^>]*>([^<]*)<\/t>/g)].map((x) => x[1]).join('')) : type === 'str' ? un(raw ?? '') : raw;
      if (v === undefined || v === '') continue;
      const row = rows.get(+m[2]) || new Map(); row.set(colIdx(m[1]), { v: String(v), num: type === 'n' && Number.isFinite(+raw), fmt: xfs[s] || '' }); rows.set(+m[2], row);
    }
    return { name: un(name), rows };
  });
}

export async function fetchDocs(page, wants) {
  const names = await docNames(page);
  if (!names) return { why: 'no --session (a finished Discover run)' };
  const picked = (wants === 'all' ? names : names.filter((n) => wants.some((w) => (w instanceof RegExp ? w.test(n) : n.toLowerCase().endsWith(w))))).filter((n, i, l) => l.indexOf(n) === i);
  if (!picked.length) return { why: `none of ${Array.isArray(wants) ? wants.join(',') : wants} among the saved documents ${names.join(',') || '(none)'}; run journey_docs.mjs --session first` };
  const files = []; for (const name of picked) files.push({ name, path: await downloadDoc(page, name), ext: ext(name) });
  return { files };
}
export const docStep = (wants, check, good) => async (ctx) => {
  const { page, docFiles } = ctx;
  const got = docFiles ? { files: docFiles } : await fetchDocs(page, wants);
  if (got.why) return blocked(got.why);
  const c = checks();
  try { const msg = await check({ ...ctx, files: got.files, c }); return verdict(c, msg || good); } catch (e) { if (e instanceof Blocked) return blocked(e.message); throw e; }
};
export const ofExt = (files, ...exts) => files.filter((f) => exts.includes(f.ext));
export const firstOf = (files, ...exts) => { const f = ofExt(files, ...exts)[0]; need(f, `no ${exts.join('/')} among the saved documents ${files.map((x) => x.name).join(',')}; run journey_docs.mjs --session first`); return f; };
export const pairOf = (files, a1, a2) => {
  const x = ofExt(files, a1); const y = ofExt(files, a2); const hit = x.find((f) => y.some((g) => stem(g.name) === stem(f.name)));
  need(hit, `no ${a1} and ${a2} with the same name among ${files.map((f) => f.name).join(',')}; generate both of one use case or run with journey_docs.mjs --session`);
  return [hit, y.find((g) => stem(g.name) === stem(hit.name))];
};

export const LABELS = ['Problem/Opportunity', 'Solution', 'Benefits', 'Value'];
export const hasLabels = (text, labels = LABELS) => labels.filter((l) => !new RegExp(`(^|[^\\w/])${l.replace('/', '\\/')}([^\\w/]|$)`).test(text));
export const pdfPageOf = (pages, re) => pages.findIndex((p) => re.test(p.text));

export function infographicParts(page, img) {
  const out = {}; const rows = { 'Problem/Opportunity': 0, Solution: 0, Benefits: 1, Value: 1 }; const col = { 'Problem/Opportunity': 0, Solution: 1, Benefits: 0, Value: 1 };
  const alone = (w) => page.words.filter((o) => LABELS.includes(o.t) && Math.abs(o.y0 - w.y0) < 3).length < 3;
  for (const l of LABELS) {
    const c = page.words.filter((w) => w.t === l && alone(w) && (w.x0 >= page.w / 2) === !!col[l] && (w.y0 > page.h * 0.45) === !!rows[l]).sort((p, q) => p.y0 - q.y0)[0];
    out[l] = c || null;
  }
  const scale = img.w / page.w; const bottom = page.h - 50; const split = Math.min(...[out.Benefits, out.Value].filter(Boolean).map((w) => w.y0), bottom);
  return Object.fromEntries(LABELS.map((l) => { const w = out[l]; if (!w) return [l, null]; const top = rows[l] ? w.y1 : w.y1; const lo = rows[l] ? bottom : split - 2; const x0 = col[l] ? page.w / 2 : 0; const x1 = col[l] ? page.w : page.w / 2;
    return [l, { x0: x0 * scale, x1: x1 * scale, y0: top * scale, y1: lo * scale }]; }));
}

export async function openPdfOptions(page) {
  const sid = await (await import('./batchlib.mjs')).session();
  if (!sid) return { why: 'no --session (a finished Discover run)' };
  await page.goto(`${APP}/#/review/${sid}`, { waitUntil: 'domcontentloaded' }); await settle(page, 4000);
  await page.getByRole('tab', { name: /^Overview/ }).first().click({ timeout: 30000 }).catch(() => {}); await settle(page, 1500);
  await page.locator('[data-overview-panel=documents]').click({ timeout: 15000 }).catch(() => {}); await settle(page, 2000);
  const gen = page.locator('[data-overall-doc] button', { hasText: 'Generate' }).first();
  if (!(await gen.count())) return { why: 'no overall-document Generate button on the Overview documents panel' };
  await gen.click(); await settle(page, 2000);
  const dlg = page.locator('[role=dialog]');
  const pdfKind = page.locator('[data-doc-kind=pdf]'); if (await pdfKind.count() && (await pdfKind.getAttribute('aria-checked')) !== 'true') await pdfKind.click();
  const sw = page.locator('[data-doc-include-infographic]');
  for (let k = 0; k < 14 && !(await sw.count()); k++) { const next = dlg.getByRole('button', { name: /^Next/ }).first(); if (!(await next.count())) break; await next.click(); await settle(page, 1200); }
  return (await sw.count()) ? { sw } : { why: 'the PDF options page with the "Include infographic page" switch was not reached in the Strategy Docs dialog' };
}
export const guarded = (check, good) => async (ctx) => { const c = checks(); try { const msg = await check(ctx.page, c); return verdict(c, msg || good); } catch (e) { if (e instanceof Blocked) return blocked(e.message); throw e; } };
