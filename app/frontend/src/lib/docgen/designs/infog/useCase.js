// REQ-625, REQ-623, REQ-624: the use case story page: header (icon, pills, title, problem and solution, score ring), a 4-step flow from the row's own
// fields, boxes (Problem, Solution, Who, Value, KPIs, Data; an empty one is left out) and the go/inspire footer with the link to the use case.
import { P, pill, ring, arrow } from './shapes.js';
import { frame, LAND, PORT } from './common.js';
import { textBlock, esc, FONT, measure } from './text.js';
import { icon, iconDisc } from './icons.js';
import { iconFor } from '../../../iconWords.js';
import { storyOf } from './story.js';
import { BRAND_NAME, NOVA_SVG, useCaseUrl } from '../../../brand.js';
import { moneyText } from '../../../valueWizard.js';

const M = 40; const GAP = 20;
const txt = (x, y, s, o = {}) => (s ? textBlock(x, y, o.w, s, { size: 20, ...o }) : { svg: '', h: 0 });
const first = (s) => String(s || '').split(/(?<=[.!?])\s+(?=[A-Z0-9$])/)[0] || '';
const tablesOf = (row) => String(row['Tables Involved'] || '').split(/[,;]\s*/).map((t) => t.trim()).filter(Boolean);
const shortName = (t) => t.split('.').pop();
const bandOf = (row) => String(row.Quality || row.Priority || '').trim();
const scoreOf = (row) => { const n = Number(row['Inspire Score'] ?? row.bob_score); return Number.isFinite(n) && String(row['Inspire Score'] ?? row.bob_score ?? '') !== '' ? n : null; };

function box(x, y, w, h, key, title, inner) {
  return `<g data-box="${key}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="#fff" stroke="${P.panel2}" stroke-width="2"/>${txt(x + 18, y + 14, title.toUpperCase(), { w: w - 36, weight: 700, color: P.grey, spacing: 1 }).svg}${inner}</g>`;
}

function bodies(row, S, value, tables, w, h) {
  const inW = w - 36; const top = 50; const room = h - top - 12; const lines = Math.max(1, Math.floor(room / 24.4));
  const out = [];
  if (S.statement) out.push(['problem', 'Problem', (x, y) => txt(x + 18, y + top, S.statement, { w: inW, maxLines: lines, color: P.body }).svg]);
  if (S.solution) out.push(['solution', 'Solution', (x, y) => txt(x + 18, y + top, S.solution, { w: inW, maxLines: lines, color: P.body }).svg]);
  const who = [['Sponsor', S.sponsor], ['Beneficiary', S.who]].filter(([, v]) => v);
  if (who.length) out.push(['who', 'Who', (x, y) => who.map(([k, v], i) => txt(x + 18, y + top + i * Math.min(60, room / who.length), `${k}: ${v}`, { w: inW, maxLines: 2, color: P.body }).svg).join('')]);
  const years = (value?.yearly || []).filter((r) => r && Number.isFinite(Number(r.likely))).slice(0, 3);
  const amount = value && Number.isFinite(Number(value.amount)) ? moneyText(value.currency || 'USD', value.amount) : '';
  if (amount || years.length || value?.text) {
    out.push(['value', 'Value', (x, y) => {
      if (!amount && !years.length) return txt(x + 18, y + top, value.text, { w: inW, maxLines: lines, color: P.body }).svg;
      const left = txt(x + 18, y + top + 4, amount || moneyText(value.currency || 'USD', years[years.length - 1].likely), { w: 160, size: 36, weight: 800, color: P.lava, maxLines: 1 }).svg;
      if (!years.length) return left;
      const mx = Math.max(...years.map((r) => Number(r.likely))) || 1; const bh = Math.max(40, room - 40); const bw = 40;
      const bx0 = x + w - 18 - years.length * (bw + 16) + 16;
      return left + years.map((r, i) => { const hh = Math.max(6, bh * Number(r.likely) / mx); const bx = bx0 + i * (bw + 16);
        return `<g data-bar="${i + 1}"><rect x="${bx}" y="${(y + top + bh - hh).toFixed(1)}" width="${bw}" height="${hh.toFixed(1)}" rx="6" fill="${P.green}"/>${txt(bx + bw / 2, y + top + bh + 4, `Y${i + 1}`, { w: bw + 16, anchor: 'middle', color: P.grey }).svg}</g>`; }).join('');
    }]);
  }
  const kpis = (Array.isArray(row.KPIs) ? row.KPIs : []).map((k) => String(k?.name || '').trim()).filter(Boolean).slice(0, 3);
  if (kpis.length) out.push(['kpis', 'KPIs', (x, y) => kpis.map((k, i) => { const step = Math.min(40, room / kpis.length); const yy = y + top + i * step;
    return `<g data-kpi="${i + 1}">${icon(iconFor(k, 'target'), x + 18, yy, 24, P.blue)}${txt(x + 52, yy + 1, k, { w: inW - 34, maxLines: 1, color: P.body }).svg}</g>`; }).join('')]);
  if (tables.length) out.push(['data', 'Data used', (x, y) => {
    let cx = x + 18; let cy = y + top; const rows = Math.max(1, Math.floor(room / 40)); let shown = 0; let r = 0;
    const chips = [];
    for (const t of tables) { const n = shortName(t); const cw = Math.round(measure(n, 20, 600) + 24); if (cx + cw > x + w - 18) { cx = x + 18; cy += 40; r++; } if (r >= rows) break;
      chips.push(`<g data-table="${esc(t)}"><rect x="${cx}" y="${cy}" width="${cw}" height="34" rx="17" fill="${P.panel}"/>${txt(cx + 12, cy + 6, n, { w: cw, weight: 600, color: P.body, maxLines: 1 }).svg}</g>`); cx += cw + 8; shown++; }
    const more = tables.length - shown; let tail = '';
    if (more > 0) { const label = `+${more}`; const cw = Math.round(measure(label, 20, 700) + 24); if (cx + cw > x + w - 18) { cx = x + 18; cy += 40; }
      tail = `<g data-table-more="${more}"><rect x="${cx}" y="${cy}" width="${cw}" height="34" rx="17" fill="${P.panel2}"/>${txt(cx + 12, cy + 6, label, { w: cw, weight: 700, color: P.grey }).svg}</g>`; }
    return chips.join('') + tail; }]);
  return out;
}

// The story page of one use case: { svg, width, height }.
export function storyPage(row, { orientation = 'landscape', value = null, appUrl = '', sessionId = '', business = '', date = '', accent = '' } = {}) {
  const land = orientation !== 'portrait'; const { w: W, h: H } = land ? LAND : PORT;
  const S = storyOf(row); const tables = tablesOf(row); const score = scoreOf(row); const band = bandOf(row);
  const ink = accent || P.lava; const id = String(row.No || ''); const url = useCaseUrl(appUrl, sessionId, id);
  let g = '';
  // header band
  const hx = M + 76;
  g += iconDisc(iconFor(`${S.domain} ${row.Subdomain || ''}`, 'layers'), M + 32, 62, 32, ink);
  let px = hx; const py = 20;
  for (const [t, fill, c] of [[[S.domain, row.Subdomain].filter(Boolean).join(' / '), P.ink, '#fff'], [id, P.panel2, P.ink], [S.technique || S.kind, P.blue, '#fff']]) {
    if (!t) continue; const p = pill(px, py, t, fill, c, 20); g += p.svg; px += Math.round(measure(t, 20, 700) + 28) + 10;
  }
  const rw = 150; const tw = W - hx - M - rw;
  const title = txt(hx, 62, S.title, { w: tw, size: 40, weight: 800, color: P.ink, maxLines: 1, lh: 1.08 });
  g += title.svg;
  const prob = txt(M, 118, first(S.statement), { w: W - 2 * M - rw, maxLines: 1, color: P.body }); g += prob.svg;
  const sol = txt(M, 148, first(S.solution), { w: W - 2 * M - rw, maxLines: 1, color: P.grey }); g += sol.svg;
  if (score !== null) {
    const cx = W - M - 62; g += `<g data-part="score">${ring(cx, 82, 44, 10, Math.min(1, score / 10), ink)}${txt(cx, 66, score.toFixed(1), { w: 90, size: 28, weight: 800, anchor: 'middle', color: P.ink }).svg}${band ? txt(cx, 150, band, { w: 150, anchor: 'middle', weight: 700, color: P.grey, maxLines: 1 }).svg : ''}</g>`;
  }
  // flow
  const fy = 190; const fh = 110; const fw = (W - 2 * M - 3 * GAP) / 4;
  const shot = S.screen || S.kind;
  const steps = [
    ['Data', tables.length ? `${tables.length} table${tables.length > 1 ? 's' : ''}: ${shortName(tables[0])}` : 'Source data', 'database'],
    ['Technique', S.technique || S.kind || 'Model', iconFor(S.technique, 'brain')],
    ['Output', shot || 'Result', iconFor(shot, 'monitor')],
    ['Acts', S.who || S.sponsor || 'The team', 'users'],
  ];
  g += `<g data-part="flow">${steps.map(([cap, label, ic], i) => { const x = M + i * (fw + GAP);
    return `<g data-step="${i + 1}"><rect x="${x}" y="${fy}" width="${fw}" height="${fh}" rx="14" fill="${P.panel}"/>${iconDisc(ic, x + 40, fy + fh / 2, 28, P.blue)}${txt(x + 80, fy + 14, cap.toUpperCase(), { w: fw - 92, weight: 700, color: P.grey, spacing: 1 }).svg}${txt(x + 80, fy + 42, label, { w: fw - 92, weight: 700, color: P.ink, maxLines: 2 }).svg}</g>${i < 3 ? arrow(x + fw + 4, fy + fh / 2, x + fw + GAP - 4, fy + fh / 2, P.grey, 3, 8) : ''}`; }).join('')}</g>`;
  // boxes
  const by = fy + fh + GAP + 6; const bottom = H - 76; const cols = land ? 3 : 2;
  const pre = bodies(row, S, value, tables, 100, 100).map((b) => b[0]);
  const n = pre.length; const rows = Math.ceil(n / cols) || 1; const bh = Math.min(land ? 400 : 340, (bottom - by - (rows - 1) * GAP) / rows);
  const bw = (W - 2 * M - (cols - 1) * GAP) / cols;
  bodies(row, S, value, tables, bw, bh).forEach(([key, title, draw], i) => { const x = M + (i % cols) * (bw + GAP); const y = by + Math.floor(i / cols) * (bh + GAP);
    g += box(x, y, bw, bh, key, title, draw(x, y)); });
  // footer
  const ty = H - 52; const inner = NOVA_SVG.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');
  g += `<svg x="${M}" y="${ty - 4}" width="40" height="40" viewBox="0 0 32 32" data-part="nova">${inner}</svg>`;
  const foot = [BRAND_NAME, business, date].filter(Boolean); let fx = M + 52;
  foot.forEach((t, i) => { g += txt(fx, ty + 2, t, { w: 400, weight: i ? 400 : 800, color: i ? P.grey : P.ink, maxLines: 1 }).svg; fx += measure(t, 20, i ? 400 : 800) + 24; });
  if (id) {
    const label = `Open ${id} in ${BRAND_NAME}`; const lw = Math.round(measure(label, 20, 700)) + 8; const lx = W - M - lw;
    const t = `<text x="${lx}" y="${ty + 20}" font-family="${FONT}" font-size="20" font-weight="700" fill="${P.blue}" text-decoration="underline">${esc(label)}</text>`;
    g += url ? `<a href="${esc(url)}" data-link="${lx},${ty - 4},${lw},32">${t}</a>` : t;
  }
  return { svg: frame('story', land ? 'landscape' : 'portrait', W, H, '', g, { concept: 'story', uc: id }), width: W, height: H };
}
