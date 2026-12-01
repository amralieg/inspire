// FX-113 (REQ-503): the Excel summary. The universal entry works in Node (tests) and in the browser (Vite).
import writeXlsxFile from 'write-excel-file/universal';
import { EXCEL_COLUMNS } from './docOptions.js';
import { buildDocModel } from './docModel.js';
import { v130View, STRATEGY_PATH_SEPARATOR } from '../v130UseCase.js';

const text = (v) => ({ value: v == null ? '' : String(v), wrap: true, align: 'left', alignVertical: 'top' });
const num = (v) => (Number.isFinite(v) ? { value: v, type: Number } : text(''));

const projectionText = (u) => (u.value?.yearly || []).map((y) => `Y${y.year}: ${y.low}-${y.likely}-${y.high}`).join('; ');

const lines = (items) => text((items || []).join('\n'));

// C24 (REQ-465): where the App opens one use case (#/review/<run>/<id>, as hashLink reads it); empty when the App address or the run is unknown.
const useCaseLink = (m, u) => (m.appUrl && m.sessionId && u.id ? `${String(m.appUrl).replace(/\/+$/, '')}/#/review/${encodeURIComponent(m.sessionId)}/${encodeURIComponent(u.id)}` : '');
const quote = (v) => String(v).replace(/"/g, '""');
// The ID is a HYPERLINK formula: the sheet writer has no link cell, the cell XML takes the formula without its leading equals sign, and Excel and Sheets draw the formula as a link.
const idCell = (m, u) => {
  const link = useCaseLink(m, u);
  return link ? { value: `HYPERLINK("${quote(link)}","${quote(u.id)}")`, type: 'Formula', color: '#0B57D0', align: 'left', alignVertical: 'top' } : text(u.id);
};

const CELL = {
  id: (u) => text(u.id), // replaced by idCell in buildXlsx, which knows the model
  name: (u) => text(u.name),
  inspire_score: (u) => num(u.score),
  value: (u) => num(u.value ? u.value.amount : null),
  value_status: (u) => text(u.value ? u.value.status : 'not calculated yet'),
  domain: (u) => text(u.domain),
  statement: (u) => text(u.statement),
  use_case_story: (u) => text(u.solution),
  value_story: (u) => text(u.value?.story),
  projection: (u) => text(projectionText(u)),
  tables: (u) => text((u.tables || []).join(', ')),
  business_value: (u) => text(u.businessValue), sponsor: (u) => text(u.sponsor), beneficiary: (u) => text(u.beneficiary), technique: (u) => text(u.technique),
  type: (u) => text(u.type), priority_alignment: (u) => text(u.priorityAlignment), strategic_alignment: (u) => text(u.strategicAlignment),
  kpis: (u) => lines(u.kpis), key_results: (u) => lines(u.keyResults), measures: (u) => lines(u.measures), financial: (u) => lines(u.financial),
  non_financial: (u) => lines(u.nonFinancial), foundations: (u) => lines(u.foundations),
};
const WIDTH = { name: 40, statement: 60, use_case_story: 60, value_story: 50, projection: 40, tables: 40, business_value: 50, design: 60, kpis: 40, key_results: 50, measures: 50, financial: 40, non_financial: 40, strategic_alignment: 40 };

// RC2-W4-08 (T-DOC-06): one column per strategy level; a cell holds the goals the use case serves at that depth of its strategy paths (the paths the PDF strategy section reads).
const goalsByLevel = (uc) => {
  const levels = [];
  for (const path of v130View(uc).paths) path.split(STRATEGY_PATH_SEPARATOR).map((p) => p.trim()).filter(Boolean).forEach((part, d) => { levels[d] = [...new Set([...(levels[d] || []), part])]; });
  return levels;
};

// REQ-525: only the header fill follows the theme (dark: its page colour); the cells stay on the white sheet.
// rawUseCases: the saved use cases in the model's order, the source of the strategy paths.
export async function buildXlsx(model, columnIds, theme = null, rawUseCases = null, levelNames = [], extra = []) {
  const cols = (columnIds || []).filter((id) => CELL[id]);
  const withLevels = (columnIds || []).includes('strategy_levels'); // one pick: a column per strategy level
  const label = (id) => EXCEL_COLUMNS.find((c) => c.id === id)?.label || id;
  const strategy = withLevels && (rawUseCases || []).length === model.useCases.length ? rawUseCases.map(goalsByLevel) : [];
  const depth = Math.max(0, ...strategy.map((l) => l.length));
  const head = (v) => ({ value: v, fontWeight: 'bold', backgroundColor: theme?.headFill || '#1B3139', color: '#FFFFFF' });
  const header = [...cols.map((id) => head(label(id))), ...Array.from({ length: depth }, (_, d) => head(levelNames[d] || `Strategy level ${d + 1}`)), ...extra.map((x) => head(x.key))];
  const rows = model.useCases.map((u, i) => [...cols.map((id) => (id === 'id' ? idCell(model, u) : CELL[id](u))), ...Array.from({ length: depth }, (_, d) => text((strategy[i][d] || []).join('; '))), ...extra.map((x) => text(x.cells[i]))]);
  return writeXlsxFile([header, ...rows], { sheet: 'Use cases', columns: [...cols.map((id) => ({ width: WIDTH[id] || 16 })), ...Array.from({ length: depth }, () => ({ width: 30 })), ...extra.map(() => ({ width: 24 }))] }).toBlob();
}

// REQ-610 E: every key of the use case objects as a column: nested keys joined with '.', arrays of scalars one per line, arrays of objects as JSON.
const flat = (v, key, out) => {
  if (v == null) out[key] = '';
  else if (Array.isArray(v)) out[key] = v.some((x) => x && typeof x === 'object') ? JSON.stringify(v) : v.join('\n');
  else if (typeof v === 'object') Object.entries(v).forEach(([k, x]) => flat(x, `${key}.${k}`, out));
  else out[key] = String(v);
};
// The EXCEL_COLUMNS first, then every other key (first seen first); rows keep the order of `useCases`.
export function buildUseCasesXlsx(useCases, values, businessName, theme = null) {
  const model = buildDocModel({ businessName, useCases, values, options: { languages: ['English'] } });
  const rows = (useCases || []).map((uc) => { const out = {}; Object.entries(uc || {}).forEach(([k, v]) => flat(v, k, out)); return out; });
  const keys = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  return buildXlsx(model, EXCEL_COLUMNS.map((c) => c.id), theme, useCases, [], keys.map((key) => ({ key, cells: rows.map((r) => r[key] ?? '') })));
}
