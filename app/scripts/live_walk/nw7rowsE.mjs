import { readFileSync } from 'node:fs';
import { a, APP, settle, blocked, checks, reviewPage } from './batchlib.mjs';
import { verdict, openValue, zipList } from './nw7lib.mjs';
import { Blocked, need, norm, nWords, unzipText, pdfPages, pdfRaster, solidBlock, countPixels, isInk, isDark, pptxSlides, xlsxSheets, firstOf, ofExt, pairOf, LABELS, hasLabels, infographicParts, openPdfOptions } from './nw7libE.mjs';

const requireText = (p) => readFileSync(p, 'utf8');
const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const gapOf = (p, q) => ({ x: Math.max(0, Math.max(p.x, q.x) - Math.min(p.x + p.width, q.x + q.width)), y: Math.max(0, Math.max(p.y, q.y) - Math.min(p.y + p.height, q.y + q.height)) });
const ucSlides = (S) => S.slides.filter((s) => /^slide:uc_(info|card):/.test(s.marker));
const idOfSlide = (s) => s.marker.replace(/^slide:uc_(info|card):/, '');
const wordSet = (t) => new Set((String(t).toLowerCase().match(/[a-z\u00c0-\u024f]{4,}/g) || []));

export async function check552(page, c) {
  await page.goto(`${APP}/#/launch`, { waitUntil: 'domcontentloaded' }); await page.evaluate(() => { try { localStorage.removeItem('db_tune_from_data'); } catch { /* blocked */ } }); await page.reload({ waitUntil: 'domcontentloaded' }); await settle(page, 2500);
  await page.getByRole('button', { name: /Settings/ }).first().click({ timeout: 15000 }).catch(() => {});
  const opt = page.locator('[data-tune-from-data] input[type=checkbox]').first();
  if (!(await opt.count())) { c.ok(false, 'the Settings panel has no "Tune values from the data" option'); return ''; }
  c.ok(await opt.isChecked(), 'Settings: the tune-values option is ticked on a fresh browser (default)');
  if (!(await reviewPage(page))) throw new Blocked('no --session (a finished Discover run)');
  const run = page.locator('[data-run-value-box]').first(); const roi = page.locator('[data-inspire-value-box]').first();
  need(await run.count(), 'the run has no value box on Review (no calculated or estimated value yet)');
  if (!(await roi.count())) c.ok(false, 'no ROI box ([data-inspire-value-box]) on the run');
  else { const g = gapOf(await run.boundingBox(), await roi.boundingBox()); c.ok((g.x === 0 && g.y <= 48) || (g.y === 0 && g.x <= 48), `ROI box sits next to the Inspire value box (gap ${Math.round(g.x)}px across, ${Math.round(g.y)}px down)`); }
  const o = await openValue(page); need(!o.why, o.why || '');
  const dopt = o.dialog.locator('[data-tune-from-data] input[type=checkbox]').first();
  if (!(await dopt.count())) { c.ok(false, 'the Value view has no tune-values option'); return ''; }
  c.ok(await dopt.isChecked(), 'Value view: the tune-values option is ticked by default');
  c.ok(/records go\/inspire counted/i.test(norm(await o.dialog.innerText())), 'Value view says the figures use the records go/inspire counted');
  return 'option ticked in Settings and the Value view, ROI box next to the Inspire value';
}

export async function check563({ files, c }) {
  need(ofExt(files, 'pdf').length, `no PDF among the saved documents ${files.map((f) => f.name).join(',')}; run journey_docs.mjs --session first`);
  for (const f of files) {
    if (f.ext === 'pdf') {
      const pages = await pdfPages(f.path); c.ok(pages.length > 0, `${f.name}: ${pages.length} pages`);
      for (const [i, p] of pages.entries()) {
        const out = p.words.filter((w) => w.x0 < 18 || w.y0 < 18 || w.x1 > p.w - 18 || w.y1 > p.h - 18); c.ok(!out.length, `${f.name} p${i + 1}: ${out.length} words closer than 18pt to the page edge or clipped (${out[0]?.t})`);
        const tiny = p.words.filter((w) => w.y1 - w.y0 < 7.5); c.ok(!tiny.length, `${f.name} p${i + 1}: ${tiny.length} words under 7.5pt (${tiny[0]?.t})`);
        const img = await pdfRaster(f.path, i + 1, 36); const ink = countPixels(img, { x0: 0, x1: img.w, y0: 0, y1: img.h }, (px) => px.some((v) => v < 235)); c.ok(ink > img.w * img.h * 0.002, `${f.name} p${i + 1}: the rendered page is blank`);
      }
    } else if (f.ext === 'pptx') {
      const S = pptxSlides(f.path); c.ok(S.slides.length > 0, `${f.name}: ${S.slides.length} slides`);
      S.slides.forEach((s, i) => {
        const out = s.boxes.filter((b) => b.x < -S.w * 0.01 || b.y < -S.h * 0.01 || b.x + b.cx > S.w * 1.01 || b.y + b.cy > S.h * 1.01); c.ok(!out.length, `${f.name} slide ${i + 1}: ${out.length} shapes run off the slide`);
        const small = s.sizes.filter((z) => z < 1200); c.ok(!small.length, `${f.name} slide ${i + 1}: text under 12pt (${Math.min(...small) / 100}pt)`);
      });
    } else if (f.ext === 'docx') {
      const x = unzipText(f.path, 'word/document.xml'); const sz = [...x.matchAll(/<w:sz w:val="(\d+)"/g)].map((m) => +m[1]); c.ok(x.length > 0 && sz.every((z) => z >= 18), `${f.name}: text under 9pt`);
      const mar = /<w:pgMar ([^>]*)\/>/.exec(x)?.[1] || ''; const m = [...mar.matchAll(/w:(top|bottom|left|right)="(\d+)"/g)].map((q) => +q[2]); c.ok(m.length === 4 && m.every((v) => v >= 720), `${f.name}: page margins ${m.join(',')} twips, under half an inch or absent`);
    } else if (f.ext === 'svg') {
      const raw = requireText(f.path); const vb = /viewBox="[\d.\s-]*?\s([\d.]+)\s[\d.]+"/.exec(raw); const sizes = [...raw.matchAll(/font-size[=:]\s*"?([\d.]+)/g)].map((m) => +m[1]);
      c.ok(!!vb && sizes.length > 0 && Math.min(...sizes) / +vb[1] >= 0.007, `${f.name}: smallest text ${Math.min(...sizes)} on a ${vb?.[1]} wide canvas is not readable`);
    } else if (f.ext === 'xlsx') c.ok(xlsxSheets(f.path).some((s) => s.rows.size > 0), `${f.name}: no sheet has cells`);
  }
  return `${files.length} documents rendered and measured (text inside the page margins, no tiny type, no blank page, slide shapes on the slide)`;
}

export async function check564({ files, c }) {
  const S = pptxSlides(firstOf(files, 'pptx').path); const pdf = await pdfPages(firstOf(files, 'pdf').path); const svg = requireText(firstOf(files, 'svg').path);
  const all = unzipText(firstOf(files, 'pptx').path, '*.xml');
  c.ok(S.slides.length > 0, 'a PowerPoint with slides');
  c.ok(S.media.length > 0 && S.slides.some((s) => s.pics > 0 || s.charts > 0), 'graphics: pictures or charts on the slides');
  c.ok(S.slides.some((s) => s.marker === 'slide:infographic') && ucSlides(S).some((s) => s.marker.startsWith('slide:uc_info:')), 'the deck uses the recommended infographic layout (At a glance slide, use case info slides)');
  c.ok(!/Databricks\s+strategic\s+AI/i.test(all) && !/Databricks\s+strategic\s+AI/i.test(svg) && !pdf.some((p) => /Databricks\s+strategic\s+AI/i.test(p.text)), 'no "Databricks strategic AI" in the deck, PDF or infographic');
  const sum = S.slides.filter((s) => s.marker === 'slide:summary'); c.ok(sum.length === 1 && nWords(sum[0].text) <= 60, `executive summary slide: ${sum.length} slides, ${sum[0] ? nWords(sum[0].text) : 0} words (at most 60)`);
  const ex = pdf.findIndex((p) => /The opportunity\./.test(p.text) && /Where to start\./.test(p.text)); c.ok(ex >= 0, 'the PDF has the executive summary page (The opportunity ... Where to start)');
  if (ex >= 0) c.ok(nWords(pdf[ex].text) <= 350, `PDF executive summary page: ${nWords(pdf[ex].text)} words (at most 350, one short page)`);
  const dom = (t) => /business domains/i.test(t.replace(/\d+\s+business domains/gi, ''));
  c.ok(!pdf.some((p) => dom(p.text)), 'PDF: no domains list page and no Business domains entry');
  c.ok(!S.slides.some((s) => dom(s.text) || /^slide:domains/.test(s.marker)), 'PPTX: no domains list slide and no Business domains entry');
  c.ok((svg.match(/<(path|rect|circle|polygon|ellipse)\b/g) || []).length >= 8 && /<svg/.test(svg), 'the infographic is drawn as graphics');
  return 'PPTX with graphics and the infographic layout, short executive summary, no "Databricks strategic AI", no domains list in PDF or deck';
}

export async function check593c({ files, c, page, includeSwitch }) {
  firstOf(files, 'pdf');
  const found = (await Promise.all(ofExt(files, 'pdf').map(async (f) => (await pdfPages(f.path)).map((p, i) => ({ f, p, i })).filter(({ p }) => /At a glance/i.test(p.text) && !hasLabels(p.text).length)))).flat();
  c.ok(found.length === 1, `${found.length} infographic pages (At a glance with Problem/Opportunity, Solution, Benefits, Value) in ${ofExt(files, 'pdf').length} PDFs; expected 1`);
  if (found.length === 1) {
    const { f, p, i } = found[0]; const img = await pdfRaster(f.path, i + 1, 72); const parts = infographicParts(p, img);
    for (const l of LABELS) { if (!parts[l]) { c.ok(false, `infographic part "${l}" heading not found in its quarter of the page`); continue; } c.ok(solidBlock(img, parts[l], isInk, 12, 3), `infographic part "${l}" draws a chart (a bar, tile or step circle) under its heading`); }
  }
  let sw = includeSwitch; if (!sw) { const o = await openPdfOptions(page); need(!o.why, o.why || ''); sw = o.sw; }
  c.ok(await sw.isChecked(), 'the "Include infographic page" switch is on by default');
  return 'the PDF holds one At a glance page whose four parts each draw a chart; the include switch is on by default';
}

export async function check593f({ files, c }) {
  const [pdfF, pptxF] = pairOf(files, 'pdf', 'pptx'); const S = pptxSlides(pptxF.path); const pages = await pdfPages(pdfF.path); const pdfText = pages.map((p) => p.text).join(' ');
  const uc = ucSlides(S); c.ok(uc.length > 0, `${uc.length} use case slides in ${pptxF.name}`);
  for (const s of uc) { const miss = hasLabels(s.text, LABELS.slice(0, 3)); c.ok(!miss.length, `slide ${idOfSlide(s)}: missing headings ${miss.join(',')}`); }
  c.ok(!hasLabels(S.slides.map((s) => s.text).join('\n'), ['Value']).length, 'PPTX has the Value heading');
  const dis = S.slides.filter((s) => s.marker === 'slide:disclaimer'); c.ok(dis.length === 1 && nWords(dis[0].text) > 3, `${dis.length} disclaimer slides with text`);
  const miss = hasLabels(pdfText); c.ok(!miss.length, `PDF headings missing: ${miss.join(',')}`);
  c.ok(pages.some((p) => /disclaimer/i.test(p.text)), 'PDF has the disclaimer page');
  const have = wordSet(pdfText);
  for (const s of uc) { const ws = [...wordSet(s.text.replace(new RegExp(LABELS.map(esc).join('|'), 'g'), ''))]; const hit = ws.filter((w) => have.has(w)).length; c.ok(pdfText.includes(idOfSlide(s)) && ws.length > 0 && hit / ws.length >= 0.8, `use case ${idOfSlide(s)}: ${hit}/${ws.length} slide words are in the PDF (id in PDF: ${pdfText.includes(idOfSlide(s))})`); }
  return `${pdfF.name} and ${pptxF.name} carry the same headings, disclaimer and use case content`;
}

export async function check593g({ files, c, page, useCaseIds }) {
  const [pdfF, pptxF] = pairOf(files, 'pdf', 'pptx'); const S = pptxSlides(pptxF.path); const pages = await pdfPages(pdfF.path);
  let ids = useCaseIds; if (!ids) { need(await reviewPage(page), 'no --session (a finished Discover run)'); ids = (await page.locator('[data-row-key]').evaluateAll((l) => l.map((e) => e.getAttribute('data-row-key') || ''))).filter((x) => /^[A-Za-z0-9_-]+$/.test(x)); }
  need(ids.length, 'the Review page lists no use case rows ([data-row-key]) to compare the documents with');
  const uc = ucSlides(S);
  for (const id of ids) {
    const sl = uc.filter((s) => idOfSlide(s) === id); c.ok(sl.length === 1, `PPTX: ${sl.length} slides for ${id}, expected 1`);
    if (sl.length === 1) { c.ok(new RegExp(`(^|\\n)${esc(id)} · `).test(sl[0].text), `PPTX ${id}: the slide title starts with the use case ID`); c.ok(!hasLabels(sl[0].text, LABELS.slice(0, 3)).length, `PPTX ${id}: card headings Problem/Opportunity, Solution, Benefits`); }
    const pg = pages.filter((p) => p.words.some((w) => w.t === id && w.y0 < p.h * 0.22) && !hasLabels(p.text, LABELS.slice(0, 3)).length); c.ok(pg.length === 1, `PDF: ${pg.length} use case pages titled ${id} with the card headings, expected 1`);
  }
  return `${ids.length} use cases: one PDF page and one PPTX slide each, ID in the title, card headings present`;
}

export async function check624({ files, c }) {
  const pdf = await pdfPages(firstOf(files, 'pdf').path); const pptx = firstOf(files, 'pptx'); const xlsx = firstOf(files, 'xlsx'); const svg = requireText(firstOf(files, 'svg').path);
  c.ok(/go\/inspire/.test(pdf[0]?.text || ''), 'PDF page 1 names go/inspire');
  const pn = pdf.length > 1 ? 1 : 0; const foot = pdf[pn].words.filter((w) => w.y0 > pdf[pn].h * 0.9); const nameW = foot.find((w) => /go\/inspire/.test(w.t));
  if (!nameW) c.ok(false, `PDF page ${pn + 1} footer has no go/inspire name`);
  else { const line = foot.filter((w) => Math.abs(w.y0 - nameW.y0) < 4); const left = line.reduce((m, w) => (w.x0 < m.x0 ? w : m)); const img = await pdfRaster(firstOf(files, 'pdf').path, pn + 1, 72);
    c.ok(countPixels(img, { x0: left.x0 - 22, x1: left.x0 - 1, y0: left.y0 - 4, y1: left.y1 + 4 }, isDark) >= 6, `PDF page ${pn + 1} footer: the Nova mark is drawn left of the go/inspire name`); }
  const S = pptxSlides(pptx.path); const cover = S.slides[0]; c.ok(!!cover && cover.marker === 'slide:cover' && /go\/inspire/.test(cover.text) && cover.picNames.includes('brand:nova'), 'PPTX cover has the go/inspire name and the brand:nova picture');
  const sheets = xlsxSheets(xlsx.path); const files2 = zipList(xlsx.path);
  c.ok(sheets.some((s) => [...s.rows.values()].some((r) => [...r.values()].some((x) => x.v === 'go/inspire'))), 'Excel has a cell reading go/inspire');
  c.ok(files2.some((f) => /^xl\/media\/.+\.(png|svg|jpe?g)$/.test(f)) && files2.filter((f) => /^xl\/drawings\/drawing\d+\.xml$/.test(f)).some((f) => /<xdr:pic>/.test(unzipText(xlsx.path, f))), 'Excel embeds the Nova picture in a drawing');
  c.ok(/data-part="nova"/.test(svg) && />\s*go\/inspire\s*</.test(svg), 'infographic has the Nova mark and the go/inspire name');
  return 'go/inspire name and Nova mark found in the PDF, PPTX, Excel and infographic';
}

export async function check757({ files, c, mvps }) {
  const list = mvps || String(a.mvps || '').split(/[|,]/).map((x) => x.trim()).filter(Boolean); need(list.length, 'pass --mvps "<name>|<name>" (the deployed MVP use case names the table must list)');
  const sheet = xlsxSheets(firstOf(files, 'xlsx').path).find((s) => /inspire/i.test(s.name)); if (!sheet) { c.ok(false, 'the workbook has no Inspire tab'); return ''; }
  const rows = [...sheet.rows.keys()].sort((x, y) => x - y); const at = rows.find((r) => [...sheet.rows.get(r).values()].some((x) => x.v.trim() === 'Use Cases: Assets and DBUs by Product'));
  if (at === undefined) { c.ok(false, 'the Inspire tab has no "Use Cases: Assets and DBUs by Product" table'); return ''; }
  const body = rows.filter((r) => r > at); const hr = body[0]; const head = hr === undefined ? new Map() : sheet.rows.get(hr);
  const cols = [...head.entries()].map(([i, x]) => ({ i, h: x.v }));
  const total = cols.find((x) => /total/i.test(x.h) && /\$\s*dbus|usd.?dbus/i.test(x.h)); c.ok(!!total, `a "$DBUs Total" column (headers: ${cols.map((x) => x.h).join(' | ')})`);
  const prod = cols.filter((x) => x !== total && x.i !== cols[0]?.i); const wh = prod.find((x) => /warehouse/i.test(x.h)); c.ok(!!wh, 'a warehouse $DBUs column');
  c.ok(prod.length > 0 && prod.every((x) => /\$\s*dbus|usd.?dbus/i.test(x.h)), `every amount column is in $DBUs, not DBUs (${prod.map((x) => x.h).join(' | ')})`);
  const data = []; for (const r of body.slice(1)) { if (r !== (data.length ? data.at(-1).r + 1 : body[1])) break; data.push({ r, row: sheet.rows.get(r) }); }
  c.ok(rows.every((r) => r <= (data.at(-1)?.r ?? hr ?? at)), 'the table is the bottom block of the Inspire tab');
  for (const m of list) c.ok(data.some((d) => norm(d.row.get(cols[0]?.i)?.v || '').toLowerCase().includes(m.toLowerCase())), `deployed MVP "${m}" is a row of the table`);
  if (total) for (const d of data) { const sum = prod.reduce((s, x) => s + (+d.row.get(x.i)?.v || 0), 0); const t = d.row.get(total.i); c.ok(!!t && t.num && Math.abs(+t.v - sum) <= 0.01 + Math.abs(sum) * 0.001, `row ${d.r}: $DBUs Total ${t?.v} equals the sum of the products ${sum.toFixed(2)}`); }
  const nums = data.flatMap((d) => [...d.row.entries()].filter(([i, x]) => i !== cols[0]?.i && x.num).map(([, x]) => x)); c.ok(nums.length > 0 && nums.every((x) => x.fmt && x.fmt !== 'General'), `${nums.filter((x) => !x.fmt || x.fmt === 'General').length} of ${nums.length} numbers have no number format`);
  return `${data.length} rows, all ${list.length} deployed MVPs, warehouse and $DBUs Total columns, numbers formatted`;
}
