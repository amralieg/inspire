// FX-113 (REQ-503), REQ-622, REQ-623: the Excel: Summary, Use cases, By domain and Data used. The universal entry works in Node (tests) and in the browser (Vite).
import JSZip from 'jszip';
import { EXCEL_COLUMNS, DEFAULT_EXCEL_COLUMNS } from './docOptions.js';
import { buildDocModel } from './docModel.js';
import { BRAND_NAME, novaPng, runUrl, useCaseUrl as caseLink } from '../brand.js';
import { portfolioChartSvg } from './designs/ucCharts.js';
import { METRIC_HEX } from '../metricStyle.js';
import { PRIORITY_BANDS } from '../useCaseFields.js';
import { moneyText } from '../valueWizard.js';
import { VALUE_CAVEATS } from '../valueLabels.js';
import { v130View, STRATEGY_PATH_SEPARATOR } from '../v130UseCase.js';

const LINK = { color: { argb: 'FF0B57D0' }, underline: true };
const MONEY = '"$"#,##0';
// The score bands (0 to 10) of the wireframe: label, fill and text colour.
const BANDS = [[9, 'Ultra high', 'D9F2E4', '14663D'], [8, 'Very high', 'E8F5D9', '3D6B14'], [7, 'High', 'FFF4D6', '8A6100'], [5, 'Medium', 'FDE7D3', '9A4A00'], [-Infinity, 'Low', 'FBE0E0', '9B1C1C']];
const bandOf = (score) => (Number.isFinite(score) ? BANDS.find(([min]) => score >= min) : null);
const quote = (v) => String(v).replace(/"/g, '""');
// A link cell is a HYPERLINK formula with its text as the cached result: Excel and Sheets draw it as a link, and the cell reads as its text.
const link = (url, label) => (url ? { value: { formula: `HYPERLINK("${quote(url)}","${quote(label)}")`, result: String(label) }, font: LINK } : { value: String(label) });
const lines = (items) => (items || []).join('\n');
// RC11K3-K12-01: a money cell is the shared value text (moneyText), never a raw number that Excel shows as 1.3E+21.
const yearOf = (u, n, m) => { const y = (u.value?.yearly || []).find((x) => Number(x.year) === n); return y && Number.isFinite(Number(y.likely)) ? moneyText(u.value.currency, Number(y.likely), m?.language) : null; };

// Each column: the cell for one use case, { value, font?, numFmt?, fill? }; `m` is the model (the App address and run), the link cells need it.
const CELL = {
  id: (u, m) => link(caseLink(m.appUrl, m.sessionId, u.id), u.id),
  name: (u) => ({ value: u.name }),
  domain: (u) => ({ value: u.domain }),
  subdomain: (u) => ({ value: u.subdomain }),
  inspire_score: (u) => { const b = bandOf(u.score); return { value: Number.isFinite(u.score) ? u.score : null, numFmt: '0.0', fill: b?.[2], font: b ? { bold: true, color: { argb: `FF${tone('score')}` } } : undefined }; }, // REQ-631: the number is score blue; the tier shows in the fill and the Quality column
  quality: (u) => ({ value: u.quality || bandOf(u.score)?.[1] || '' }),
  priority: (u) => ({ value: Number.isFinite(u.priorityScore) ? PRIORITY_BANDS.find(([min]) => u.priorityScore >= min)[1] : '' }),
  value: (u) => ({ value: u.value ? u.value.text : null, font: VALUE_FONT() }),
  value_status: (u) => ({ value: u.value ? u.value.status : 'not calculated yet' }),
  y1: (u, m) => ({ value: yearOf(u, 1, m), font: VALUE_FONT() }), y2: (u, m) => ({ value: yearOf(u, 2, m), font: VALUE_FONT() }), y3: (u, m) => ({ value: yearOf(u, 3, m), font: VALUE_FONT() }),
  type: (u) => ({ value: u.type }), technique: (u) => ({ value: u.technique }), sponsor: (u) => ({ value: u.sponsor }), beneficiary: (u) => ({ value: u.beneficiary }),
  tables_count: (u) => ({ value: (u.tables || []).length }),
  tables: (u) => ({ value: (u.tables || []).join(', ') }),
  best_of_best_reason: (u) => ({ value: u.bobReason }),
  statement: (u) => ({ value: u.statement }),
  use_case_story: (u) => ({ value: u.solution }),
  value_story: (u) => ({ value: u.value?.story }),
  business_value: (u) => ({ value: u.businessValue }),
  priority_alignment: (u) => ({ value: u.priorityAlignment }), strategic_alignment: (u) => ({ value: u.strategicAlignment }),
  kpis: (u) => ({ value: lines(u.kpis) }), key_results: (u) => ({ value: lines(u.keyResults) }), measures: (u) => ({ value: lines(u.measures) }), financial: (u) => ({ value: lines(u.financial) }),
  non_financial: (u) => ({ value: lines(u.nonFinancial) }), foundations: (u) => ({ value: lines(u.foundations) }),
  open: (u, m) => link(caseLink(m.appUrl, m.sessionId, u.id), `Open in ${BRAND_NAME}`),
};
const WIDTH = { id: 12, name: 40, domain: 20, subdomain: 20, inspire_score: 9, quality: 12, priority: 12, value: 16, y1: 14, y2: 14, y3: 14, statement: 60, use_case_story: 60, value_story: 50, tables: 40, business_value: 50, kpis: 40, key_results: 50, measures: 50,
  financial: 40, non_financial: 40, priority_alignment: 40, strategic_alignment: 40, open: 20 };

// RC2-W4-08 (T-DOC-06): one column per strategy level; a cell holds the goals the use case serves at that depth of its strategy paths (the paths the PDF strategy section reads).
const goalsByLevel = (uc) => {
  const levels = [];
  for (const path of v130View(uc).paths) path.split(STRATEGY_PATH_SEPARATOR).map((p) => p.trim()).filter(Boolean).forEach((part, d) => { levels[d] = [...new Set([...(levels[d] || []), part])]; });
  return levels;
};

// REQ-631: the headline figures wear their colours: value red, score blue, discovery cost saved green (METRIC_HEX); header fills and the value numbers use them.
const tone = (m) => METRIC_HEX[m].replace('#', '');
const VALUE_FONT = () => ({ color: { argb: `FF${tone('value')}` } });
const TONE = { inspire_score: 'score', value: 'value', y1: 'value', y2: 'value', y3: 'value' };
const fill = (argb) => ({ type: 'pattern', pattern: 'solid', fgColor: { argb: `FF${argb}` } });
const base64 = (bytes) => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000)); return btoa(s); };
const put = (cell, c) => {
  cell.value = c.value ?? null;
  cell.alignment = { wrapText: true, vertical: 'top', horizontal: 'left' };
  if (c.font) cell.font = c.font;
  if (c.numFmt) cell.numFmt = c.numFmt;
  if (c.fill) cell.fill = fill(c.fill);
};
// One sheet from a header (strings) and rows (arrays of cell objects), with the header's fill, its widths, and optionally the frozen header row and ID column plus a filter on every column.
function sheet(wb, name, header, rows, { widths = [], headFill, frozen = false, tones = [], rtl = false } = {}) {
  const ws = wb.addWorksheet(name, frozen || rtl ? { views: [{ ...(frozen ? { state: 'frozen', xSplit: 1, ySplit: 1 } : {}), ...(rtl ? { rightToLeft: true } : {}) }] } : {});
  ws.columns = header.map((_, i) => ({ width: widths[i] || 16 }));
  const head = ws.addRow(header);
  head.eachCell((c, k) => { c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = fill(tones[k - 1] ? tone(tones[k - 1]) : headFill); c.alignment = { vertical: 'middle', wrapText: true }; });
  rows.forEach((r, i) => {
    const row = ws.addRow([]);
    r.forEach((c, k) => { put(row.getCell(k + 1), c); if (i % 2 && !c.fill) row.getCell(k + 1).fill = fill('F6F4F0'); }); // banded rows
  });
  if (frozen && header.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: header.length } };
  return ws;
}

// REQ-525: only the header fill follows the theme (dark: its page colour); the cells stay on the white sheet.
// rawUseCases: the saved use cases in the model's order, the source of the strategy paths. model.nova ({ bytes }): the mark for the Summary (drawn in the browser when absent).
export async function buildXlsx(model, columnIds, theme = null, rawUseCases = null, levelNames = [], extra = [], format = 'xlsx', { chartPng } = {}) {
  const cols = (columnIds || []).filter((id) => CELL[id]);
    const label = (id) => EXCEL_COLUMNS.find((c) => c.id === id)?.label || id;
  const aligned = (rawUseCases || []).length === model.useCases.length; // a column per strategy level and per row filter, always
  const strategy = aligned && (rawUseCases || []).length === model.useCases.length ? rawUseCases.map(goalsByLevel) : [];
  const depth = Math.max(0, ...strategy.map((l) => l.length));
  const filterOf = (i) => (aligned && Array.isArray(rawUseCases[i]?.data_filters) ? rawUseCases[i].data_filters : []);
  const filterCols = [...new Set(model.useCases.flatMap((_, i) => filterOf(i).map((f) => String(f.column))))];
  const headFill = (theme?.headFill || '#1B3139').replace('#', '');
  const { default: ExcelJS } = await import('exceljs'); // lazy: the main bundle does not carry the writer
  const wb = new ExcelJS.Workbook();
  const us = model.useCases;
  const money = (n) => ({ value: moneyText(model.total?.currency, n, model.language), font: VALUE_FONT() });

  // Summary: the mark, the name, the run, the totals and the top 10 by score.
  const top = [...us].filter((u) => Number.isFinite(u.score)).sort((a, b) => b.score - a.score).slice(0, 10);
  const domains = [...new Set(us.map((u) => u.domain || '(no domain)'))];
  const nova = model.nova ?? (await novaPng(128).catch(() => null));
  const sum = wb.addWorksheet('Summary', model.rtl ? { views: [{ rightToLeft: true }] } : {});
  sum.columns = [{ width: 16 }, { width: 44 }, { width: 22 }, { width: 10 }, { width: 18 }];
  sum.getCell('B1').value = BRAND_NAME; sum.getCell('B1').font = { bold: true, size: 22 };
  sum.getRow(1).height = 40;
  if (nova?.bytes) sum.addImage(wb.addImage({ base64: base64(nova.bytes), extension: 'png' }), { tl: { col: 0.1, row: 0.1 }, ext: { width: 44, height: 44 } });
  sum.getCell('B3').value = model.businessName || ''; sum.getCell('B3').font = { bold: true, size: 14 };
  sum.getCell('B4').value = `AI use case catalog, ${new Date().toISOString().slice(0, 10)}`;
  const run = runUrl(model.appUrl, model.sessionId);
  if (run) { const c = link(run, `Open this run in ${BRAND_NAME}`); sum.getCell('B5').value = c.value; sum.getCell('B5').font = c.font; }
  [['Use cases', us.length], ['Domains', domains.length], ['Total value', model.total?.text || '']].forEach(([k, v], i) => { sum.getCell(`A${7 + i}`).value = k; sum.getCell(`A${7 + i}`).font = { bold: true }; sum.getCell(`B${7 + i}`).value = v; sum.getCell(`B${7 + i}`).alignment = { horizontal: 'left' }; if (k === 'Total value') sum.getCell(`B${7 + i}`).font = VALUE_FONT(); });
  sum.mergeCells('C7:E10'); Object.assign(sum.getCell('C7'), { value: VALUE_CAVEATS, font: { italic: true, size: 9 }, alignment: { wrapText: true, vertical: 'top', horizontal: 'left' } }); // REQ-594m: the three disclaimers beside the headline total
  if (chartPng) { // REQ-809/810: the priority graph on the Summary, every circle labelled with its UC part
    const bytes = await chartPng(portfolioChartSvg('matrix', us, { w: 900, h: 400 })).catch(() => null);
    if (bytes?.length) sum.addImage(wb.addImage({ base64: base64(bytes), extension: 'png' }), { tl: { col: 5.3, row: 1 }, ext: { width: 720, height: 320 } });
  }
  const got = model.consultant; // REQ-631: the discovery cost saved, the same figure the other exports show, in green
  if (got) {
    Object.assign(sum.getCell('A10'), { value: 'Discovery cost saved', font: { bold: true } });
    Object.assign(sum.getCell('B10'), { value: got.amount, numFmt: MONEY, font: { bold: true, color: { argb: `FF${tone('saved')}` } }, alignment: { horizontal: 'left' } });
  }
  sum.getCell('A11').value = 'Top 10 by score'; sum.getCell('A11').font = { bold: true, size: 12 };
  ['ID', 'Use case', 'Domain', 'Score', 'Value (USD)'].forEach((h, i) => { const c = sum.getCell(12, i + 1); c.value = h; c.font = { bold: true, color: { argb: 'FFFFFFFF' } }; c.fill = fill(i === 3 ? tone('score') : i === 4 ? tone('value') : headFill); });
  top.forEach((u, i) => ['id', 'name', 'domain', 'inspire_score', 'value'].forEach((id, k) => put(sum.getCell(13 + i, k + 1), CELL[id](u, model))));

  // Use cases: every ticked column, then the strategy levels, then the extra columns.
  const head = [...cols.map(label), ...Array.from({ length: depth }, (_, d) => levelNames[d] || `Strategy level ${d + 1}`), ...filterCols.map((c) => `Filter: ${c}`), ...extra.map((x) => x.key)];
  const rows = us.map((u, i) => [...cols.map((id) => CELL[id](u, model)), ...Array.from({ length: depth }, (_, d) => ({ value: (strategy[i][d] || []).join('; ') })), ...filterCols.map((c) => ({ value: filterOf(i).filter((f) => String(f.column) === c).map((f) => f.text).join('; ') })), ...extra.map((x) => ({ value: x.cells[i] }))]);
  const widths = [...cols.map((id) => WIDTH[id] || 16), ...Array.from({ length: depth + filterCols.length }, () => 30), ...extra.map(() => 24)];
  sheet(wb, 'Use cases', head, rows, { widths, headFill, rtl: !!model.rtl, frozen: true, tones: cols.map((id) => TONE[id]) });

  if (format === 'csv') return new Blob([await wb.csv.writeBuffer({ sheetName: 'Use cases' })], { type: 'text/csv' }); // the Use cases sheet as CSV: the same rows

  // By domain: one row per domain; its top use case is linked.
  const groups = new Map();
  us.forEach((u) => { const k = u.domain || '(no domain)'; groups.set(k, [...(groups.get(k) || []), u]); });
  const byDomain = [...groups].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([d, list]) => {
    const scored = list.filter((u) => Number.isFinite(u.score));
    const best = [...scored].sort((a, b) => b.score - a.score)[0] || list[0];
    return [{ value: d }, { value: list.length }, { value: scored.length ? scored.reduce((s, u) => s + u.score, 0) / scored.length : null, numFmt: '0.0', font: { color: { argb: `FF${tone('score')}` } } }, money(list.reduce((s, u) => s + (u.value?.amount || 0), 0)),
      link(caseLink(model.appUrl, model.sessionId, best.id), `${best.id} ${best.name}`)];
  });
  sheet(wb, 'By domain', ['Domain', 'Use cases', 'Average score', 'Total value (USD)', 'Top use case'], byDomain, { widths: [28, 12, 14, 20, 60], headFill, rtl: !!model.rtl, tones: [null, null, 'score', 'value'] });

  // Data used: one row per table, with the use cases that use it.
  const used = new Map();
  us.forEach((u) => (u.tables || []).forEach((t) => used.set(t, [...(used.get(t) || []), u.id])));
  const data = [...used].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])).map(([t, ids]) => [{ value: t }, { value: ids.length }, { value: ids.join(', ') }]);
  sheet(wb, 'Data used', ['Table', 'Use cases', 'Use case IDs'], data, { widths: [60, 12, 80], headFill, rtl: !!model.rtl });

  // exceljs writes the quotes of a formula as &quot;; plain quotes are valid in element text and keep the formulas readable to every reader (and to the tests).
  const zip = await JSZip.loadAsync(await wb.xlsx.writeBuffer());
  await Promise.all(Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).map(async (f) => zip.file(f, (await zip.file(f).async('string')).replace(/<f>[^<]*<\/f>/g, (x) => x.replace(/&quot;/g, '"')))));
  return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
}

// REQ-656: the one-click workbook holds the 17 default columns (no raw-key dump).
const NORM = (k) => String(k).toLowerCase().replace(/[^a-z0-9]/g, '');
const SHOWN_KEYS = new Set(['no', 'id', 'name', 'usecase', 'businessdomain', 'domain', 'subdomain', 'inspirescore', 'qualityscore', 'priorityscore', 'priority', 'valueestimate', 'type', 'sponsor', 'tablesinvolved', 'statement', 'businessvalue', 'kpis', 'strategyalignment', 'strategypath', 'datafilters', 'bestofbest', 'bestofbestreason', 'belowbar', 'belowbarreason']);
const flat = (v, key, out) => {
  if (v == null || v === '') return;
  if (Array.isArray(v)) { if (v.every((x) => x == null || typeof x !== 'object')) out[key] = v.filter((x) => x != null && x !== '').join('; '); else out[key] = JSON.stringify(v); return; }
  if (typeof v === 'object') { for (const [k, x] of Object.entries(v)) flat(x, `${key}.${k}`, out); return; }
  out[key] = v;
};
export const extraColumnsOf = (useCases) => {
  const flats = (useCases || []).map((uc) => { const out = {}; for (const [k, v] of Object.entries(uc && typeof uc === 'object' ? uc : {})) if (!SHOWN_KEYS.has(NORM(k))) flat(v, k, out); return out; });
  const keys = [...new Set(flats.flatMap((f) => Object.keys(f)))];
  return keys.map((key) => ({ key, cells: flats.map((f) => (f[key] == null ? '' : f[key])) }));
};

export function buildUseCasesXlsx(useCases, values, businessName, theme = null, format = 'xlsx', { appUrl = '', sessionId = '', allColumns = false } = {}) {
  const model = { ...buildDocModel({ businessName, useCases, values, options: { languages: ['English'] } }), appUrl, sessionId: String(sessionId) };
  return buildXlsx(model, DEFAULT_EXCEL_COLUMNS, theme, useCases, [], allColumns ? extraColumnsOf(useCases) : [], format);
}
