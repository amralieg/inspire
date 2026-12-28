// C29 (REQ-571, REQ-574): the 12 approved infographic concepts, each drawn for one use case in landscape (1240 x 698, 16:9) and in
// portrait (1240 x 1754, A4). The two orientations re-flow the drawing (other positions, sizes and arrangement), never scale one picture.
// Every page has the same story frame: the display id and technique, the title, the problem, the value made big, the concept's picture
// (a process diagram with icons), who uses it and how often. Content comes from content.js (the AI pick, else the use case itself).
import { AGENT_VALUE_EN as EN } from '../../agentModel.js';
import { P, tint, f1, ribbon, badge, callout, blob, ring, curve, hex, pill, chevron, arrow } from './shapes.js';
import { iconFor } from '../../../iconWords.js';
import { icon, iconDisc, distinctIcons } from './icons.js';
import { textBlock, label, SQUEEZE, esc, wrap, tidy, measure, keepShown, shows, slot, hasText, phrase } from './text.js';
import { chevronSteps, cycle, funnel, hubSpokes, decisionSplit } from './process.js';
import { unitGrid } from './pictogram.js';
import { dashboardScreen, dataStack, person, mapField, constellation } from './scenes.js';
import { frame, useCaseLink, hero, heroPaint, heroWidth, tagline, leader, spline } from './common.js';

export const SIZE = { landscape: { w: 1240, h: 698 }, portrait: { w: 1240, h: 1754 } };
const BOX = { landscape: { x: 40, y: 200, w: 1160, h: 244 }, row: { x: 40, y: 228, w: 1160, h: 330 }, portrait: { x: 48, y: 600, w: 1144, h: 900 } };
const cols = () => [P.lava, P.amber, P.blue, P.green, P.purple, P.cyan];
const fitSize = (text, max, width) => { let s = max; while (s > 20 && heroWidth(text, s) > width) s -= 2; return s; };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// A numbered list of steps with an icon disc each (the "how it works" in a small space). Returns { svg, h }.
function stepList(x, y, w, steps0, o = {}) {
  const r = o.r || 18; const size = o.size || 20; const gap = o.gap ?? 8; const cs = o.colors || cols(); let yy = y; let svg = '';
  // adapt: a step that does not fit one line takes two or three, and the steps that no longer fit the height are left out (never a cut phrase).
  const tw = w - 2 * r - 12; const mlOf = (st) => (o.adapt ? Math.min(3, wrap(st.label, tw, size, o.weight || 600).length) : o.maxLines || 1);
  // A step whose label does not show goes with its icon; the next one takes its row.
  const steps = keepShown(steps0, (st) => shows(tw, st.label, { size, weight: o.weight || 600, maxLines: mlOf(st) }));
  for (let i = 0; i < steps.length; i += 1) { const st = steps[i]; const ml = mlOf(st);
    const t = textBlock(x + 2 * r + 12, yy + r - size * 0.62, tw, st.label, { size, weight: o.weight || 600, color: o.ink || P.ink, maxLines: ml });
    const rowH = Math.max(2 * r, t.h + (r - size * 0.62)); if (o.adapt && i > 0 && yy + rowH - y > (o.maxH || 1e9)) break;
    svg += slot(iconDisc(st.icon, x + r, yy + r, r, cs[i % cs.length]), t.svg); yy += rowH + gap;
  }
  return { svg: svg && `<g data-process="steps">${svg}</g>`, h: svg ? yy - y - gap : 0 };
}
// Steps in one row: an icon disc, its label to the right, a small arrow to the next one. Each step takes the width its label needs and the
// room left is shared as equal gaps (the arrow in the middle of each), so a short label never leaves a wide hole before the next step.
function inlineFlow(x, y, w, steps0, o = {}) {
  const r0 = o.r || 22; const lo = { size: o.size || 20, weight: 600, maxLines: 3 };
  const steps = keepShown(steps0, (st, n) => shows(w / n - 2 * r0 - 40, st.label, lo));
  const n = steps.length; const tw = w / Math.max(1, n) - 2 * r0 - 40; const r = r0; const cs = o.colors || cols(); let svg = '';
  const tOpt = { size: o.size || 20, weight: 600, color: o.ink || P.ink, maxLines: 3 };
  const d0 = textBlock.dropped; const cw = steps.map((st) => 2 * r + 10 + textBlock(0, 0, tw, st.label, tOpt).w); textBlock.dropped = d0;
  const gap = n > 1 ? (w - cw.reduce((a, z) => a + z, 0)) / (n - 1) : 0; let sx = x;
  steps.forEach((st, i) => {
    svg += slot(iconDisc(st.icon, sx + r, y + r, r, cs[i % cs.length]), textBlock(sx + 2 * r + 10, y + r - 23, tw, st.label, tOpt).svg);
    if (i < n - 1) svg += chevron(sx + cw[i] + gap / 2 - 8, y + r - 10, 16, 20, o.arrow || P.grey, true, 0.5);
    sx += cw[i] + gap; });
  return n ? `<g data-process="flow">${svg}</g>` : '';
}
// Steps as discs joined by arrows, each label centred under its disc.
function miniFlow(x, y, w, steps0, o = {}) {
  const lo = { size: o.size || 20, weight: 600, maxLines: o.maxLines || 2 };
  const steps = keepShown(steps0, (st, n) => shows(w / n - 20, st.label, lo));
  const n = steps.length; const seg = w / n; const r = o.r || 30; const cs = o.colors || cols(); let svg = '';
  steps.forEach((st, i) => { const cx = x + seg * i + seg / 2;
    if (i < n - 1) svg += curve([cx + r + 8, y + r], [cx + seg / 2, y + r - 18], [cx + seg / 2, y + r - 18], [cx + seg - r - 12, y + r], P.grey, 4, { head: 14 });
    svg += slot(iconDisc(st.icon, cx, y + r, r, cs[i % cs.length]) + badge(cx + r * 0.8, y + r * 0.2, 15, String(i + 1), P.ink),
      textBlock(cx, y + 2 * r + 12, seg - 20, st.label, { size: o.size || 20, weight: 600, color: o.ink || P.ink, anchor: 'middle', maxLines: o.maxLines || 2 }).svg); });
  return n ? `<g data-process="flow">${svg}</g>` : '';
}

// The steps the picture does not already show (a footer never repeats a line of the picture).
const unused = (steps, ...shown) => { const seen = new Set(shown.flat().filter(Boolean).map(String)); return steps.filter((x) => !seen.has(x.label)); };

// The page: header (id, technique, title, problem, the value), the concept's picture, the footer (who uses it, the screen or the logo).
// The four parts (REQ-593 D13), each with its own icon: the problem, the solution, the benefits and the value, from the use case's own fields.
// The labels come from the document labels (info_why, info_what, info_benefit, info_value), so they translate like the PDF and the deck.
// Each part is a card: a coloured top edge, the icon and heading, 2-3 lines of the use case's own words and one graphic from its data:
// the key number (problem), the data flow tables -> technique -> screen (solution), KPI chips (benefits), a value bar (value).
const kpiIcon = (d) => (/decreas|down|reduc|lower|minimi|fewer|less/.test(d) ? 'trendDown' : /increas|up|grow|higher|maxim|more|improv/.test(d) ? 'trendUp' : 'target');
const tableName = (t) => { const n = String(t).split('.').pop().replace(/[`'"]/g, '').replace(/[_-]+/g, ' ').trim(); return n.charAt(0).toUpperCase() + n.slice(1); };
const GFX = {
  // The first number the statement gives (not the hero) as a big figure with the words around it.
  why: (c, L, x, y, w, h, o) => { const f = c.facts.find((z) => !c.hero || (z.raw !== c.hero.value)); if (!f || h < 24) return '';
    const sz = Math.max(20, Math.min(44, h)); const fw = Math.min(heroWidth(f.raw, sz) + 12, w * 0.5); const t = o.said && o.said.includes(f.raw) ? { svg: '' } : textBlock(x + fw + 6, y + 2, w - fw - 6, phrase(f.clause.replace(f.raw, '').trim() || f.clause, 40), { size: 20, color: o.muted, maxLines: Math.max(1, Math.floor(h / 24)) });
    return `<g data-gfx="figure">${hero(x, y + sz * 0.86, f.raw, fitSize(f.raw, sz, fw), P.lava)}${t.svg}</g>`; },
  // Source tables -> the technique -> the screen the team uses, three discs joined by arrows with a word under each.
  what: (c, L, x, y, w, h, o) => { const r = Math.min(14, Math.floor(h / 2)); if (r < 10) return '';
    const ns = [['database', c.tables.length ? (c.tables.length > 1 ? `${c.tables.length} ${L.tables}` : tableName(c.tables[0])) : '', P.cyan], ['brain', c.technique, P.blue], [iconFor(c.story.screen || 'monitor', 'monitor'), c.story.screen, P.green]].filter((n) => n[1]);
    // Each disc has its word beside it; the node with the widest word goes until the row fits.
    const wd = (n) => 2 * r + 6 + measure(n[1], 20, 600); while (ns.length && ns.reduce((a, n) => a + wd(n), 0) + 16 * (ns.length - 1) > w) ns.splice(ns.indexOf(ns.reduce((a, b) => (wd(b) > wd(a) ? b : a))), 1);
    let cx = x; return `<g data-gfx="flow">${ns.map((n, i) => { const [ic, text, col] = n; const t = textBlock(cx + 2 * r + 6, y + r - 12, w, text, { size: 20, weight: 600, color: o.ink, maxLines: 1 }).svg; const nx = cx + wd(n) + 16;
      const g = slot(iconDisc(ic, cx + r, y + r, r, col), t) + (i < ns.length - 1 ? arrow(nx - 14, y + r, nx - 2, y + r, P.grey, 3, 10) : ''); cx = nx; return g; }).join('')}</g>`; },
  // Up to as many KPI chips as fit, each with a trend icon from its direction.
  benefit: (c, L, x, y, w, h, o) => { const cols = w >= 480 ? 2 : 1; const cwid = (w - 8 * (cols - 1)) / cols; const n = Math.min(4, cols * Math.floor((h + 4) / 32)); const ks = c.kpis.filter((k) => measure(k.name, 20, 600) <= (cwid - 46) * SQUEEZE).slice(0, n); if (!ks.length) return '';
    return `<g data-gfx="kpis">${ks.map((k, i) => { const xx = x + (i % cols) * (cwid + 8); const yy = y + Math.floor(i / cols) * 32; const col = kpiIcon(k.dir) === 'trendDown' ? P.blue : P.green;
      return `<rect x="${f1(xx)}" y="${yy}" width="${f1(cwid)}" height="28" rx="14" fill="${tint(col)}"/>${slot(icon(kpiIcon(k.dir), xx + 8, yy + 3, 22, col, 2.2), textBlock(xx + 38, yy + 3, (cwid - 46) * SQUEEZE, k.name, { size: 20, weight: 600, color: P.ink, maxLines: 1, fit: cwid - 46 }).svg)}`; }).join('')}</g>`; },
  // The value as a big figure over a bar: a share (%) fills that much of the bar, any other value fills it whole.
  value: (c, L, x, y, w, h, o) => { if (!c.hero || h < 26) return '';
    const sz = Math.max(20, Math.min(40, h - 10)); const pct = /%$/.test(c.hero.value) ? clamp(parseFloat(c.hero.value.replace(/[^\d.]/g, '')) || 0, 3, 100) : 100; const bw = w * pct / 100;
    const fs = fitSize(c.hero.value, sz, w * 0.6); const lx = x + heroWidth(c.hero.value, fs) + 12;
    return `<g data-gfx="valuebar">${hero(x, y + sz * 0.8, c.hero.value, fs, heroPaint(c.hero))}${c.hero.label ? textBlock(lx, y + sz * 0.8 - 20, x + w - lx, c.hero.label, { size: 20, weight: 700, color: o.ink, maxLines: 1 }).svg : ''}<rect x="${x}" y="${y + h - 8}" width="${w}" height="8" rx="4" fill="${P.panel2}"/><rect x="${x}" y="${y + h - 8}" width="${f1(bw)}" height="8" rx="4" fill="url(#gHot)"/></g>`; },
};
function fourParts(c, L, x, y, w, h, grid, o) {
  const val = c.hero ? c.heroNote : L.notCalc;
  const steps = c.steps.map((x) => x.label).slice(0, 2).join(', ');
  const parts = [['why', 'alert', P.lava, [c.story.problem, c.story.insight, c.problem]], ['what', 'brain', P.blue, [c.solution.replace(/^[^:.]{1,30}:\s+/, ''), steps]], ['benefit', 'trendUp', P.green, [c.benefit, c.heroNote, c.who]], ['value', 'coin', P.amber, [val]]];
  const cw = (w - (grid[0] - 1) * 12) / grid[0]; const ch0 = (h - (grid[1] - 1) * 12) / grid[1]; const pad = 12;
  const build = (i, ch, py) => { const [k, ic, col, cands] = parts[i]; const px = x + (i % grid[0]) * (cw + 12); const iw = cw - 2 * pad;
    // Wide cards (the A4 page) put the graphic beside the text; narrow ones (the 16:9 page) put it under.
    const tw = o.side ? Math.round(iw * 0.62) : iw;
    // A card says its part in whole sentences (never a phrase cut from one): the first sentence that fits beside the graphic, else one that fits the card's width,
    // else the shortest sentence with one more line; the graphic (KPI chips, flow, figure, bar) takes what room is left under or beside the text.
    const norm = (t) => String(t || '').replace(/\s+/g, ' ').trim(); const key = (t) => norm(t).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ''); const nl = k === 'benefit' && c.kpis.length ? clamp(Math.floor((ch - 72) / 24), 1, o.lines) : o.lines; const rest = (t) => { const z = key(o.skip); if (!z || !key(t).startsWith(z) || key(t) === z) return t; const ws = norm(o.skip).split(' ').length; const r = t.split(' ').slice(ws).join(' ').replace(/^[\s,;:]+/, ''); return r.charAt(0).toUpperCase() + r.slice(1); }; const all = cands.flatMap((t) => norm(t).split(/(?<=[.!?])\s+(?=[A-Z0-9$])/)).map((t) => rest(t.trim())).filter(Boolean); const ss = all.filter((t) => key(t) !== key(o.skip)); const clauses = (t) => { const q = t.split(/,\s+/); return q.slice(0, -1).map((_, j) => q.slice(0, j + 1).join(', ')).reverse(); };
    const drawn = (wd, n, t) => { const d0 = textBlock.dropped; const r = textBlock(0, 0, wd, t, { size: 20, maxLines: n }).lines.join(' '); textBlock.dropped = d0; return r; }; const whole = (wd, n, t) => drawn(wd, n, t) === t;
    let kp = !o.side && k === 'benefit' ? GFX.benefit(c, L, px + pad, py + 33, iw, ch - 38, o) : '';
    const tiers = [...(o.side ? [[tw, nl]] : []), [iw, nl]]; let text = ''; let t0 = ''; let wd = iw; let ml = nl;
    for (const t of kp ? [] : ss) { const hit = tiers.find(([w2, n]) => whole(w2, n, t)); if (hit) { [wd, ml] = hit; text = t; t0 = t; for (const u of ss) if (/^[A-Z0-9$]/.test(u) && !key(text).includes(key(u)) && key(`${text} ${u}`) !== key(o.skip) && whole(wd, ml, `${text} ${u}`)) text = `${text} ${u}`; break; } }
    if (!text && !kp && o.side) { ml = nl + 1; text = [...ss].sort((x, z) => x.length - z.length).find((t) => whole(iw, ml, t)) || ''; }
    if (!text && !kp) { ml = nl; text = [...(ss.length ? ss : all)].flatMap((t) => [...clauses(t), phrase(t, o.cap)]).find((t) => t && key(drawn(iw, ml, t)) !== key(o.skip) && shows(iw, t, { size: 20, maxLines: ml })) || ''; }
    if (o.side && k === 'benefit' && c.kpis.length && !(text && norm(c.benefit).split(/(?<=[.!?])\s+/).some((x) => key(x).startsWith(key(t0 || text))))) { const chips = GFX.benefit(c, L, px + pad, py + 33, iw, Math.max(ch, 108) - 38, o); if (chips) { kp = chips; text = ''; } else { const t = ss.find((u) => whole(iw, o.lines, u)); if (t) { text = t; wd = iw; ml = o.lines; } } }
    const tb = textBlock(px + pad, py + 33, wd, text, { size: 20, color: o.muted, maxLines: ml });
    const beside = o.side && wd === tw && tw < iw; const gy = py + 33 + tb.h + 6;
    const g = kp || (beside ? GFX[k](c, L, px + pad + tw + 16, py + 34, iw - tw - 16, ch - 40, { ...o, said: text }) : GFX[k](c, L, px + pad, gy, iw, py + ch - 5 - gy, { ...o, said: text }));
    return { k, ic, col, px, py, tb, g, hh: ch, need: g ? 37 + (beside ? Math.max(tb.h, 40) : tb.h + 42) : 41 + tb.h }; };
  const rowOf = (i) => Math.floor(i / grid[0]); let cards = parts.map((_, i) => build(i, ch0, y + rowOf(i) * (ch0 + 12)));
  const rh = Array.from({ length: grid[1] }, (_, r) => clamp(Math.max(...cards.filter((_, i) => rowOf(i) === r).map((d) => d.need)), 60, ch0));
  const top = rh.map((_, r) => y + rh.slice(0, r).reduce((a, v) => a + v + 12, 0)); cards = parts.map((_, i) => build(i, o.side ? clamp(cards[i].need, 60, rh[rowOf(i)]) : rh[rowOf(i)], top[rowOf(i)]));
  return cards.map(({ k, ic, col, px, py, tb, g, hh }) => {
    return `<g data-ig="${k}"><rect x="${px}" y="${py}" width="${f1(cw)}" height="${f1(hh)}" rx="12" fill="${P.white}" stroke="${P.panel2}" stroke-width="2"/><path d="M${px + 12},${py + 1} H${f1(px + cw - 12)}" stroke="${col}" stroke-width="4" stroke-linecap="round"/>${slot(iconDisc(ic, px + pad + 13, py + 19, 13, col), label(px + pad + 34, py + 26, L[k], { size: 20, weight: 800, color: o.ink, fit: cw - 2 * pad - 34 }))}${tb.svg}${g}</g>`; }).join('');
}
function page(c, orient, concept, draw, o = {}) {
  const L = { why: EN.info_why, what: EN.info_what, benefit: EN.info_benefit, value: EN.info_value, notCalc: EN.info_not_calc, tables: 'tables', ...o.labels };
  const { w, h } = SIZE[orient]; const land = orient === 'landscape'; const rows = land && !draw.compact; const box = rows ? BOX.row : BOX[orient];
  const dark = !!o.dark; const ink = dark ? '#FFFFFF' : P.ink; const muted = dark ? '#C9D3DE' : P.body; const rule = dark ? '#2B3E54' : P.panel2;
  const k = { ink, muted, dark, accent: P.lava };
  const tag = [c.no, c.technique].filter(Boolean).join(' · ');
  let b = o.backdrop || '';
  const pic = draw(c, box, land, k); page.empty = !hasText(pic.svg);
  if (land) {
    const hStart = b.length;
    const tp = tag ? pill(48, 28, tag, dark ? P.lava : P.ink, P.white, 20) : { svg: '', w: -24 }; b += tp.svg + useCaseLink(c.no, o.url, 72 + tp.w, 52, { color: dark ? P.white : P.blue }).svg;
    // A title too long for two lines takes up to four (the use case name is never cut) and the problem keeps the line left under it.
    const ts = [38, 32, 28, 24].find((z) => wrap(c.title, 700, z, 800).length <= 2) || 24; const long = wrap(c.title, 700, 24, 800).length > 2;
    const t = textBlock(48, 76, 700, c.title, { size: ts, weight: 800, color: ink, lh: 1.08, maxLines: long ? 4 : 2 }); b += t.svg;
    const prL = { h: 0 };
    if (c.hero) {
      b += hero(1192, 110, c.hero.value, fitSize(c.hero.value, 84, 400), heroPaint(c.hero), 'end');
      if (c.hero.label) b += textBlock(1192, 124, 400, c.hero.label, { size: 22, weight: 700, color: ink, anchor: 'end', maxLines: 1 }).svg;
      if (c.heroNote) b += textBlock(1192, 154, 400, c.heroNote, { size: 20, color: muted, anchor: 'end', maxLines: 2 }).svg;
    }
    // No value to show: the header sits in the middle of its band instead of leaving an empty one above the picture.
    if (!c.hero) { const dy = Math.round((218 - (76 + t.h + 12 + prL.h) - 8) / 2); if (dy > 8) b = b.slice(0, hStart) + `<g transform="translate(0 ${dy})">${b.slice(hStart)}</g>`; }
    b += pic.svg;
    b += rows ? `<rect x="40" y="564" width="1160" height="2" fill="${rule}"/>` + fourParts(c, L, 48, 574, 1144, 118, [4, 1], { ink, muted, cap: 50, lines: 2 })
      : `<rect x="40" y="452" width="1160" height="2" fill="${rule}"/>` + fourParts(c, L, 48, 460, 1144, 234, [2, 2], { ink, muted, cap: 60, lines: 3, side: true });
    if (o.logo) b += `<image href="${esc(o.logo)}" x="1012" y="4" width="180" height="40" preserveAspectRatio="xMaxYMid meet"/>`;
  } else {
    const hStart = b.length;
    const tp = tag ? pill(64, 60, tag, dark ? P.lava : P.ink, P.white, 22) : { svg: '', w: -24 }; b += tp.svg + useCaseLink(c.no, o.url, 88 + tp.w, 90, { color: dark ? P.white : P.blue }).svg;
    const ts = (c.hero ? [56, 46, 40, 34] : c.problem ? [72, 64, 56, 46, 40, 34] : [104, 88, 72, 64, 56, 46, 40, 34]).find((z) => wrap(c.title, 1112, z, 800).length <= 2) || 34;
    const t = textBlock(64, 124, 1112, c.title, { size: ts, weight: 800, color: ink, lh: 1.08, maxLines: 2 }); b += t.svg;
    const pr = textBlock(64, 124 + t.h + 18, 1112, c.problem, { size: c.hero ? 28 : 32, color: muted, maxLines: 3 }); b += pr.svg;
    if (c.hero) {
      const hs = fitSize(c.hero.value, 150, 560); const hw = heroWidth(c.hero.value, hs);
      const lx = 64 + hw + 32; const lw = 1176 - lx;
      const l = c.hero.label ? textBlock(lx, 0, lw, c.hero.label, { size: 34, weight: 700, color: ink, maxLines: 2 }) : { h: -14 };
      const nh = c.heroNote ? textBlock(lx, 0, lw, c.heroNote, { size: 26, color: muted, maxLines: 2 }).h : 0;
      // The hero block sits in the middle of the space between the problem line and the rule above the picture.
      const top = 124 + t.h + 18 + pr.h; const bh = Math.max(hs * 0.95, l.h + 14 + nh); const hy = Math.round(top + Math.max(24, (566 - top - bh) / 2));
      b += hero(64, hy + hs * 0.74, c.hero.value, hs, heroPaint(c.hero));
      let ly = hy + 4;
      if (c.hero.label) { b += textBlock(lx, ly, lw, c.hero.label, { size: 34, weight: 700, color: ink, maxLines: 2 }).svg; ly += l.h + 14; }
      if (c.heroNote) b += textBlock(lx, ly, lw, c.heroNote, { size: 26, color: muted, maxLines: 2 }).svg;
    }
    // No value to show: the header block sits in the middle of its band instead of leaving an empty one under it.
    if (!c.hero) { const dy = Math.round((626 - (124 + t.h + 18 + pr.h)) / 2) + 10; if (dy > 12) b = b.slice(0, hStart) + `<g transform="translate(0 ${dy})">${b.slice(hStart)}</g>`; }
    b += `<rect x="48" y="574" width="1144" height="2" fill="${rule}"/>`;
    b += pic.svg;
    b += `<rect x="48" y="1488" width="1144" height="2" fill="${rule}"/>`;
    b += fourParts(c, L, 64, 1500, 1112, 244, [2, 2], { ink, muted, cap: 56, lines: 3, side: true, skip: c.problem });
    if (o.logo) b += `<image href="${esc(o.logo)}" x="1000" y="40" width="176" height="60" preserveAspectRatio="xMaxYMid meet"/>`;
  }
  return frame(concept, orient, w, h, '', b, { uc: c.no, concept, bg: dark ? P.ink : '#FBF9F6' });
}

// No step label fits its slot: the process row is one chevron that names how many steps there are, never no process at all.
const stepCount = (x, y, w, steps, h = 56) => (steps.length ? `<g data-process="flow">${slot(chevron(x, y, Math.min(w, 360), h, P.lava, true), label(x + 24, y + h * 0.64, `${steps.length} steps`, { size: 24, weight: 700, color: '#fff' }))}</g>` : '');

// 1. Journey road: the steps are stops on a winding road; the slowest wait is called out.
function journey(c, b, land, k) {
  // A stop whose label does not show goes, disc and number too; the road runs through the stops left, and with none it names how many steps there are.
  const lwOf = (n) => (land ? Math.min(360, (2 * (b.w - 120)) / Math.max(1, n - 1) - 40) : 568);
  const st = keepShown(c.steps, (x, n) => shows(lwOf(n), x.label, { size: land ? 20 : 24, weight: 600, maxLines: land ? 2 : 3 })); const n = st.length; const cs = cols(); let s = '';
  // The stops are the road's labels: the road with its start flag and end target goes with them.
  const road = (ends, stops) => { const t = stops || (c.steps.length ? (land ? label(b.x + b.w - 60, b.y + 110, `${c.steps.length} steps`, { size: 24, weight: 600, color: P.ink, anchor: 'end' }) : label(b.x + 330, b.y + b.h - 182, `${c.steps.length} steps`, { size: 24, weight: 600, color: P.ink })) : ''); return t ? `<g data-process="road">${slot(ends, t)}</g>` : ''; };
  if (land) {
    const sp = (b.w - 120) / Math.max(1, n - 1); const X = (i) => b.x + 60 + i * sp; const Y = (i) => b.y + (i % 2 ? 230 : 110);
    const pts = [[b.x - 30, Y(0) + 60], ...st.map((_, i) => [X(i), Y(i)]), [b.x + b.w + 30, Y(n - 1) + (n % 2 ? 60 : -60)]];
    const lw = lwOf(n); let stops = '';
    st.forEach((x, i) => { const cx = X(i); const cy = Y(i); const lc = clamp(cx, b.x + lw / 2, b.x + b.w - lw / 2);
      stops += slot(`<circle cx="${f1(cx)}" cy="${cy}" r="40" fill="#fff" filter="url(#sh)"/>${iconDisc(x.icon, cx, cy, 32, cs[i % cs.length])}${badge(cx + 30, cy - 30, 16, String(i + 1), P.ink)}`,
        textBlock(lc, i % 2 ? b.y + 282 : b.y - 2, lw, x.label, { size: 20, weight: 600, color: P.ink, anchor: 'middle', maxLines: 2 }).svg); });
    s += road(ribbon(spline(pts), 46, '#3D4A5C', { edge: '#E6E0D6', dash: '16 14' }) + iconDisc('flag', b.x + 14, Y(0) + 60, 24, P.green) + iconDisc('target', b.x + b.w - 14, Y(n - 1) + (n % 2 ? 60 : -60), 24, P.lava), stops);
    return { svg: s };
  }
  const gap = (b.h - 300) / Math.max(1, n - 1); const X = (i) => b.x + (i % 2 ? 380 : 170); const Y = (i) => b.y + 70 + i * gap;
  const pts = [[b.x + 90, b.y - 10], ...st.map((_, i) => [X(i), Y(i)]), [b.x + 280, b.y + b.h - 170]]; let stops = '';
  st.forEach((x, i) => { const cx = X(i); const cy = Y(i);
    stops += slot(`<circle cx="${cx}" cy="${f1(cy)}" r="48" fill="#fff" filter="url(#sh)"/>${iconDisc(x.icon, cx, cy, 40, cs[i % cs.length])}${badge(cx + 38, cy - 38, 18, String(i + 1), P.ink)}`,
      leader(cx + 56, cy, b.x + 556, cy) + textBlock(b.x + 576, cy - 30, 568, x.label, { size: 24, weight: 600, color: P.ink, maxLines: 3 }).svg); });
  s += road(ribbon(spline(pts), 56, '#3D4A5C', { edge: '#E6E0D6', dash: '18 16' }) + iconDisc('flag', b.x + 90, b.y + 10, 30, P.green) + iconDisc('target', b.x + 280, b.y + b.h - 190, 30, P.lava), stops);
  if (c.pain) { const y = b.y + b.h - 144;
    s += slot(`<rect x="${b.x}" y="${y}" width="${b.w}" height="128" rx="24" fill="${P.ink}"/>${icon('hourglass', b.x + 28, y + 36, 56, P.amber, 2.2)}`,
      label(b.x + 104, y + 62, c.pain.value, { size: 44, weight: 800, color: '#fff' }) + textBlock(b.x + 104, y + 76, b.w - 140, c.pain.label, { size: 24, color: '#DDE3EA', maxLines: 1 }).svg); }
  return { svg: s };
}

// The loop's heading names its cadence when that fits the line.
const loopLine = (cad, w) => { const t = `A LOOP THAT RUNS ${String(cad || '').toUpperCase()}`; return cad && measure(t, 22, 800) + 60 <= w ? t : 'A LOOP THAT RUNS AGAIN'; };

// The wheel's hub drawn inside the wheel's own diagram group.
const inWheel = (wheel, hub) => wheel.replace(/<\/g>$/, `${hub}</g>`);

// 2. Loop wheel: the steps run around a wheel that holds the headline result.
function cycleConcept(c, b, land, k) {
  // A step whose label does not show in the list goes from the wheel too (its node, icon and number); with none left there is no wheel.
  const mlOf = (n) => (land ? ((b.h - 64) / n >= 58 ? 2 : 1) : 190 / Math.ceil(n / 2) >= 60 ? 2 : 1);
  const st = keepShown(c.steps, (x, n) => shows(land ? 706 : 510, x.label, { size: 22, weight: 600, maxLines: mlOf(n) })); const n = st.length;
  const cs = [P.purple, P.pink, P.amber, P.cyan, P.blue]; let s = '';
  if (!n) return { svg: '' };
  const hubv = c.hub || c.hero;
  // With no headline value the hub names how many steps the loop has, under the loop icon, so the wheel never has an empty centre.
  const steps = (x, y, sz, ls) => slot(icon('refresh', x - sz / 2, y - sz * 0.78, sz, P.purple, 2), label(x, y + ls * 1.25, `${n} ${n === 1 ? 'step' : 'steps'}`, { size: ls, weight: 700, color: P.purple, anchor: 'middle' }));
  if (land) {
    const cx = b.x + 190; const cy = b.y + 165; const per = (b.h - 64) / n; const ml = mlOf(n);
    // Each node's label is its row in the list (number and text), so a node and its label are one slot.
    const cyc = cycle(cx, cy, 120, st, cs, { nodeR: 32, w: 10, text: (i, nd) => { const y = b.y + 56 + i * per;
      return badge(+f1(nd.x + nd.dx * 44), +f1(nd.y + nd.dy * 44), 16, String(i + 1), nd.color) + badge(456, y + 16, 16, String(i + 1), cs[i % cs.length]) + textBlock(486, y + 2, 706, st[i].label, { size: 22, weight: 600, color: P.ink, maxLines: ml }).svg; } });
    const wheel = inWheel(cyc.svg, `<circle cx="${cx}" cy="${cy}" r="76" fill="#fff" filter="url(#sh)"/>${ring(cx, cy, 66, 10, 0.7, P.purple, tint(P.purple))}${hubv ? '' : steps(cx, cy, 44, 20)}`);
    s += slot(tagline(440, b.y + 30, 'refresh', loopLine(c.cadence, land ? 700 : 1100), P.purple), wheel);
    if (hubv) s += hero(cx, cy + 16, hubv.value, fitSize(hubv.value, 46, 110), 'url(#gViolet)', 'middle');
    return { svg: s };
  }
  const cx = 620; const cy = b.y + 330; const rh = 190 / Math.ceil(n / 2);
  const cyc = cycle(cx, cy, 250, st, cs, { nodeR: 52, w: 16, text: (i, nd) => { const x0 = b.x + (i % 2) * 580; const y0 = b.y + 706 + Math.floor(i / 2) * rh;
    return badge(+f1(nd.x + nd.dx * 70), +f1(nd.y + nd.dy * 70), 18, String(i + 1), nd.color) + badge(x0 + 18, y0 + 18, 18, String(i + 1), cs[i % cs.length]) + textBlock(x0 + 50, y0 + 2, 510, st[i].label, { size: 22, weight: 600, color: P.ink, maxLines: rh >= 60 ? 2 : 1 }).svg; } });
  const wheel = inWheel(cyc.svg, `<circle cx="${cx}" cy="${cy}" r="150" fill="#fff" filter="url(#sh)"/>${ring(cx, cy, 134, 16, 0.7, P.purple, tint(P.purple))}${hubv ? '' : steps(cx, cy, 96, 30)}`);
  s += slot(tagline(b.x, b.y + 680, 'refresh', loopLine(c.cadence, land ? 700 : 1100), P.purple), wheel);
  // With a label under it the value sits higher and the label narrower, so both stay inside the ring.
  if (hubv) { const lab = hubv.label && hubv !== c.hero; s += hero(cx, cy + (lab ? -4 : 18), hubv.value, fitSize(hubv.value, lab ? 84 : 96, 200), 'url(#gViolet)', 'middle');
    if (lab) s += textBlock(cx, cy + 16, 196, hubv.label, { size: 20, color: P.body, anchor: 'middle', maxLines: 3 }).svg; }
  return { svg: s };
}

// 3. Data to decision scene: a data stack, a model, a cloud of scenarios and the screen a person decides on, on one floor.
function isometric(c, b, land, k) {
  // Four stations: data, model, scenarios, decision. With fewer than four steps the model station is named by the technique.
  const st = c.steps; const four = st.length >= 4;
  const labels = (four ? st.slice(0, 4).map((x) => x.label) : st.length === 3 ? [st[0].label, c.technique, st[1].label, st[2].label] : [...st.map((x) => x.label), c.screen || '']).slice(0, 4);
  while (labels.length < 4) labels.push('');
  const icons = four ? st.map((x) => x.icon) : ['database', 'brain', 'sparkles', 'monitor'];
  const cs = [P.cyan, P.blue, P.pink, P.green]; let s = '';
  const dots = (cx, cy, sc) => { let d = ''; for (let i = 0; i < 60; i++) { const a = i * 2.4; const rr = (14 + (i % 9) * 7) * sc; d += `<circle cx="${f1(cx + Math.cos(a) * rr * 1.25)}" cy="${f1(cy + Math.sin(a) * rr * 0.62)}" r="${f1((4 + (i % 3)) * sc)}" fill="${[P.amber, P.pink, P.purple][i % 3]}" opacity="0.8"/>`; } return `<g data-scene="scenarios">${d}</g>`; };
  const station = (i, x, y, sc) => i === 0 ? dataStack(x, y, 70 * sc, [P.cyan, P.blue, P.purple]) : i === 1 ? hex(x, y, 60 * sc, P.blue) + icon('brain', x - 26 * sc, y - 26 * sc, 52 * sc, '#fff', 2.2)
    : i === 2 ? dots(x, y, sc) : dashboardScreen(x - 110 * sc, y - 80 * sc, 220 * sc, 150 * sc, [P.blue, P.green, P.amber, P.pink]);
  // A station whose label does not show goes (its scene, icon and number); the stations left share the floor, and with none the scene is empty.
  const lo = land ? { size: 20, weight: 600, maxLines: 4, lh: 1.15 } : { size: 22, weight: 600, maxLines: 3 };
  const named = [0, 1, 2, 3].filter((i) => labels[i]); const keep = named.filter((i) => shows(land ? 266 : 440, labels[i], lo)); textBlock.dropped += named.length - keep.length;
  if (!keep.length) return { svg: '' };
  const m = keep.length;
  if (land) {
    const xs = m === 4 ? [b.x + 130, b.x + 420, b.x + 720, b.x + 1000] : keep.map((_, j) => (m === 1 ? b.x + 565 : b.x + 130 + (j * 870) / (m - 1))); const y = b.y + 120;
    s += `<path d="M${b.x + 40},${b.y + 236} L${b.x + 170},${b.y + 30} L${b.x + b.w - 10},${b.y + 30} L${b.x + b.w - 140},${b.y + 236}Z" fill="${tint('#EEF2F8')}"/>`;
    s += '<g data-process="iso-flow">';
    keep.forEach((i, j) => { const x = xs[j]; if (j < m - 1) s += curve([x + 90, y], [x + 140, y - 30], [xs[j + 1] - 150, y - 30], [xs[j + 1] - 100, y], P.grey, 5, { head: 18 });
      s += slot(station(i, x, i === 0 ? y - 10 : y, 1) + iconDisc(icons[i] || 'sparkles', x - 104, b.y + 54, 22, cs[i]) + badge(x - 82, b.y + 34, 14, String(j + 1), P.ink),
        textBlock(x, b.y + 246, 266, labels[i], { ...lo, color: P.ink, anchor: 'middle' }).svg); });
    s += '</g>' + person(b.x + 1140, b.y + 236, 120, P.lava);
    return { svg: s };
  }
  const pos = [[b.x + 260, b.y + 110], [b.x + 880, b.y + 300], [b.x + 260, b.y + 490], [b.x + 880, b.y + 680]];
  s += blob(b.x + 570, b.y + 450, 560, 420, tint('#EEF2F8'), 4);
  s += '<g data-process="iso-flow">';
  keep.forEach((i, j) => { const [x, y] = pos[j];
    if (j < m - 1) { const [nx, ny] = pos[j + 1]; const dir = nx > x ? 1 : -1; s += curve([x + dir * 150, y + 10], [x + dir * 300, y + 40], [nx - dir * 300, ny - 40], [nx - dir * 160, ny - 10], P.grey, 6, { head: 22 }); }
    s += slot(station(i, x, i === 0 ? y - 14 : y, 1.3) + iconDisc(icons[i] || 'sparkles', x - dir0(j) * 170, y - 90, 28, cs[i]) + badge(x - dir0(j) * 170 + 26, y - 116, 16, String(j + 1), P.ink),
      textBlock(x, y + (i === 3 ? 150 : 112), 440, labels[i], { ...lo, color: P.ink, anchor: 'middle' }).svg); });
  s += '</g>';
  if (c.ring) { const r = c.ring; s += ring(b.x + 1040, b.y + 70, 62, 18, r.value / 100, P.green, tint(P.green)) + label(b.x + 1040, b.y + 82, r.raw, { size: 32, weight: 800, color: P.green, anchor: 'middle' });
    s += textBlock(b.x + 950, b.y + 2, 470, r.label, { size: 22, color: P.body, anchor: 'end', maxLines: 3 }).svg; }
  return { svg: s };
}
const dir0 = (i) => (i % 2 ? -1 : 1);

// 4. Unit chart: 100 units of the value at stake, the share the use case is about filled in.
function pictogram(c, b, land, k) {
  const sh = c.share; const on = sh ? Math.round(sh.value) : 100; const unit = sh ? sh.unit : 'square';
  const big = sh ? `${sh.value}%` : (c.hero ? c.hero.value : ''); const what = sh ? sh.label : (c.hero ? c.hero.label : '');
  // The legend names what the squares are a share of; when the stake's label does not fit the line, the number alone does.
  const legendOf = (w, size) => [c.hero && `One square = 1% of ${c.hero.value} ${c.hero.label}`.trim(), c.hero && `One square = 1% of ${c.hero.value}`, 'One square = 1%'].find((t) => t && wrap(t, w, size).length <= (land ? 1 : 3));
  let s = '';
  if (land) {
    const g = unitGrid(b.x + 20, b.y + 14, 10, 100, on, unit, 24, 6, P.green, '#DDE3E8'); s += g.svg;
    const rx = b.x + 360;
    s += hero(rx, b.y + 80, big, fitSize(big, 88, 300), 'url(#gGreen)') + textBlock(rx + 320, b.y + 14, b.x + b.w - rx - 320, what, { size: 22, weight: 600, color: P.ink, maxLines: 3 }).svg;
    s += `<rect x="${rx}" y="${b.y + 112}" width="22" height="22" rx="5" fill="${P.green}"/>` + label(rx + 34, b.y + 131, legendOf(b.x + b.w - rx - 34, 20), { size: 20, color: P.body });
    s += slot(tagline(rx, b.y + 162, 'route', 'HOW IT WORKS', P.green), chevronSteps(rx, b.y + 174, b.x + b.w - rx, 52, c.steps, [P.cyan, P.blue, P.green, P.purple, P.amber], { size: 20, maxLines: 3 }).svg);
    return { svg: s };
  }
  const g = unitGrid(b.x + 10, b.y + 10, 10, 100, on, unit, 48, 14, P.green, '#DDE3E8'); s += g.svg;
  const rx = b.x + g.w + 60; const rw = b.x + b.w - rx;
  s += hero(rx, b.y + 120, big, fitSize(big, 130, rw), 'url(#gGreen)') + textBlock(rx, b.y + 150, rw, what, { size: 28, weight: 600, color: P.ink, maxLines: 4 }).svg;
  s += `<rect x="${rx}" y="${b.y + 330}" width="28" height="28" rx="6" fill="${P.green}"/>` + textBlock(rx + 42, b.y + 330, rw - 42, legendOf(rw - 42, 22), { size: 22, color: P.body, maxLines: 3 }).svg;
  s += slot(tagline(b.x, b.y + 676, 'route', 'HOW IT WORKS', P.green), chevronSteps(b.x, b.y + 700, b.w, 80, c.steps, [P.cyan, P.blue, P.green, P.purple, P.amber], { size: 22, maxLines: 3 }).svg);
  return { svg: s };
}

// 5. Before and after: today's way against the new way, the steps that make the change underneath.
function beforeafter(c, b, land, k) {
  const before = (c.before || []).slice(0, 3); const after = (c.after || []).slice(0, 3); let s = '';
  // A panel sized to its lines (never a tall panel holding one line): { svg, h }. Each line gets the fewest text lines that show a whole
  // phrase of it; a line with none, or one past the panel's most height (hMax), goes with its icon. The room left lets lines grow toward
  // their whole text. The heading, icon and panel go with the lines: with none left there is no panel.
  const panel = (x, y, w, hMax, title, ic, col, lines0, icons, size) => {
    const tw = w - 80 - size; const avail = hMax - 90; const lh = size * 1.22; const hOf = (n) => Math.max(size + 10, (n - 1) * lh + size); const sum = (a) => a.reduce((q, z) => q + z, 0);
    const minL = (t) => [1, 2, 3, 4].find((m) => shows(tw, t, { size, weight: 600, maxLines: m })) || 0; const gap = 14;
    let lines = lines0.filter((t) => minL(t)); while (lines.length && sum(lines.map((t) => hOf(minL(t)))) + gap * (lines.length - 1) > avail) lines = lines.slice(0, -1);
    textBlock.dropped += lines0.length - lines.length;
    if (!lines.length) return { svg: '', h: 0 };
    const al = lines.map(minL); const full = lines.map((t) => Math.min(4, wrap(t, tw, size, 600).length));
    for (let grew = true; grew;) { grew = false; al.forEach((n, i) => { if (n < full[i] && sum(al.map(hOf)) - hOf(n) + hOf(n + 1) + gap * (lines.length - 1) <= avail) { al[i] = n + 1; grew = true; } }); }
    const hh = al.map(hOf); const top = size >= 26 ? 76 : 70; const h = Math.round(top + sum(hh) + gap * (lines.length - 1) + 20); let yy = y + top; let body = '';
    lines.forEach((t, i) => { body += slot(icon(icons[i % icons.length], x + 26, yy + (hh[i] - size - 6) / 2, size + 6, col, 2.2), textBlock(x + 40 + size + 6, yy, tw, t, { size, weight: 600, color: P.ink, maxLines: al[i] }).svg); yy += hh[i] + gap; });
    return { svg: slot(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="24" fill="${tint(col)}"/>${iconDisc(ic, x + 40, y + 38, 22, col)}${label(x + 74, y + 46, title, { size: size + 2, weight: 800, color: col, spacing: 1.5 })}`, body), h };
  };
  const TODAY = (x, y, w, h, z) => panel(x, y, w, h, 'TODAY', 'alert', P.red, before, ['clock', 'alert', 'document'], z);
  const AFTER = (x, y, w, h, z) => panel(x, y, w, h, 'AFTER', 'check', P.green, after, ['check', 'shield', 'sparkles'], z);
  // The steps spread down the room left under y (a big numbered list, so no band of the box is left empty).
  // The list holds as many steps as the room has rows for (a row is its disc or its two lines, whichever is taller), so rows never overlap.
  const spread = (y0) => { const r = land ? 30 : 46; const size = land ? 24 : 32; const top = y0 + (land ? 56 : 80);
    const rows = Math.max(1, Math.floor((b.y + b.h - top) / (Math.max(2 * r, size * 2.22) + 8)));
    const steps = keepShown(c.steps.slice(0, 5), (st) => shows(b.w - 2 * r - 12, st.label, { size, weight: 600, maxLines: 2 }), rows);
    const rowH = steps.length ? (b.y + b.h - top) / steps.length : 0; let t = '';
    steps.forEach((st, i) => { t += stepList(b.x, top + i * rowH + Math.max(0, (rowH - 2 * r) / 2), b.w, [st], { r, size, maxLines: 2, colors: [cols()[i % 6]] }).svg; });
    return slot(tagline(b.x, y0 + (land ? 26 : 40), 'route', 'HOW IT WORKS', P.lava, { size: land ? 22 : 28 }), t); };
  // The steps in the landscape room left under the panels: a chevron row under a heading when the room holds one, else one inline row.
  const under = (y0) => (b.y + b.h - y0 >= 150
    ? slot(tagline(b.x, y0 + 26, 'route', 'HOW IT WORKS', P.lava), chevronSteps(b.x, y0 + 40, b.w, 52, c.steps, [P.cyan, P.blue, P.green, P.purple, P.amber], { size: 20, maxLines: 3 }).svg)
    : inlineFlow(b.x, y0, b.w, c.steps));
  // A list left empty (or none of whose lines shows) gets no panel: with neither list the steps fill the box, with one list its panel takes the
  // whole width; the panels take the height their lines need and the steps take the room they leave.
  const z = land ? 21 : 26; const any = (lines, w) => lines.some((t) => shows(w - 80 - z, t, { size: z, weight: 600, maxLines: 4 }));
  const two = any(before, land ? 540 : b.w) && any(after, land ? 540 : b.w);
  if (!two) {
    const one = any(before, b.w) ? TODAY : any(after, b.w) ? AFTER : null; textBlock.dropped += (one === TODAY ? after : one === AFTER ? before : [...before, ...after]).length;
    const p = one ? one(b.x, b.y, b.w, land ? 240 : 300, z) : { svg: '', h: 0 };
    if (!p.h) return { svg: spread(b.y) };
    return { svg: p.svg + (land ? under(b.y + p.h + 16) : spread(b.y + p.h + 40)) };
  }
  if (land) {
    const L = TODAY(b.x, b.y, 540, 240, 21); const R = AFTER(b.x + 620, b.y, 540, 240, 21); const ph = Math.max(L.h, R.h);
    s += L.svg + R.svg + chevron(b.x + 552, b.y + Math.min(L.h, R.h) / 2 - 30, 56, 60, P.lava, true, 0.5);
    s += under(b.y + ph + 16);
    return { svg: s };
  }
  const T = TODAY(b.x, b.y, b.w, 300, 26); const A = AFTER(b.x, b.y + T.h + 72, b.w, 300, 26);
  s += T.svg + `<path d="M${620 - 40},${b.y + T.h + 12} L${620 + 40},${b.y + T.h + 12} L620,${b.y + T.h + 60}Z" fill="${P.lava}"/>` + A.svg;
  s += spread(b.y + T.h + 72 + A.h + 20);
  return { svg: s };
}

// 6. Forecast band: the history line runs into a widening forecast band past "today".
function timeline(c, b, land, k) {
  const tr = c.trend; const down = tr && (/^-|−/.test(tr.value) || /\b(fall|falls|drop|drops|declin|down|less|fewer|lower)\b/i.test(tr.label)); const dir = down ? 1 : -1;
  const chart = (x0, x1, yT, yB, rise, spread, lineW) => {
    const mid = (yT + yB) / 2 + (dir < 0 ? 0.18 : -0.18) * (yB - yT); const tx = x0 + 0.56 * (x1 - x0); let p = '';
    const hist = Array.from({ length: 15 }, (_, i) => [x0 + (i / 14) * (tx - x0), mid + Math.sin(i * 1.7) * spread * 0.35 + Math.cos(i * 0.9) * spread * 0.2]);
    const fc = (t) => mid + dir * rise * t * t * 0.6 + dir * rise * t * 0.4;
    const up = []; const lo = []; for (let i = 0; i <= 10; i++) { const t = i / 10; const x = tx + t * (x1 - tx); up.push([x, fc(t) - spread * t]); lo.push([x, fc(t) + spread * t]); }
    p += `<path d="M${up.map((q) => q.map(f1).join(',')).join(' L')} L${lo.reverse().map((q) => q.map(f1).join(',')).join(' L')}Z" fill="${P.lava}" opacity="0.18"/>`;
    p += `<path d="${spline([hist[hist.length - 1], ...Array.from({ length: 6 }, (_, i) => [tx + ((i + 1) / 6) * (x1 - tx), fc((i + 1) / 6)])])}" stroke="${P.lava}" stroke-width="${lineW}" fill="none" stroke-dasharray="10 8"/>`;
    p += `<path d="${spline(hist)}" stroke="${P.ink}" stroke-width="${lineW}" fill="none" stroke-linecap="round"/>`;
    p += `<path d="M${f1(tx)},${yT} L${f1(tx)},${yB}" stroke="${P.grey}" stroke-width="2" stroke-dasharray="4 6"/>${slot(iconDisc('calendar', tx, yT + 4, 20, P.ink), label(tx + 30, yT + 12, 'Today', { size: 20, weight: 700, color: P.ink }))}`;
    p += label(x0 + 4, yB - 8, 'History', { size: 20, color: P.grey }) + label(tx + 16, yB - 8, 'Forecast range', { size: 20, color: P.grey });
    return { svg: `<g data-chart="forecast-band">${p}</g>`, endY: fc(1), tx };
  };
  let s = '';
  if (land) {
    s += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="242" rx="20" fill="${P.white}" filter="url(#sh)"/>`;
    const ch = chart(b.x + 30, b.x + b.w - 30, b.y + 26, b.y + 226, 60, 40, 5); s += ch.svg;
    if (tr) { const ty = dir < 0 ? b.y + 136 : b.y + 40; const xr = b.x + b.w - 40;
      s += slot(icon(dir < 0 ? 'trendUp' : 'trendDown', xr - 40, ty, 36, P.lava, 2.4), hero(xr - 50, ty + 32, tr.value, fitSize(tr.value, 40, 160), 'url(#gHot)', 'end') + textBlock(xr, ty + 44, 330, tr.label, { size: 20, color: P.body, anchor: 'end', maxLines: 2 }).svg); }
    s += inlineFlow(b.x, b.y + 264, b.w, c.steps) || stepCount(b.x, b.y + 264, b.w, c.steps);
    return { svg: s };
  }
  s += `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="560" rx="24" fill="${P.white}" filter="url(#sh)"/>`;
  const ch = chart(b.x + 40, b.x + b.w - 40, b.y + 40, b.y + 520, 150, 90, 7); s += ch.svg;
  if (tr) { const ty = dir < 0 ? b.y + 320 : b.y + 80; const xr = b.x + b.w - 50;
    s += slot(icon(dir < 0 ? 'trendUp' : 'trendDown', xr - 56, ty, 52, P.lava, 2.4), hero(xr - 70, ty + 46, tr.value, fitSize(tr.value, 60, 260), 'url(#gHot)', 'end') + textBlock(xr, ty + 66, 440, tr.label, { size: 26, color: P.body, anchor: 'end', maxLines: 3 }).svg); }
  s += slot(tagline(b.x, b.y + 612, 'route', 'HOW IT WORKS', P.lava), chevronSteps(b.x, b.y + 636, b.w, 80, c.steps, [P.cyan, P.blue, P.green, P.purple, P.amber], { size: 22, maxLines: 4 }).svg || stepCount(b.x, b.y + 636, b.w, c.steps, 80));
  return { svg: s };
}

// 7. Funnel: a wide set narrowed to the few to act on; each stage's number inside, its meaning beside it.
function funnelConcept(c, b, land, k) {
  const L0 = { tables: 'tables' };
  // A stage whose meaning does not show beside it goes, its band, icon and number too; the stages left share the funnel.
  // A side label that only repeats the subtitle is left out (the band keeps its number). Every band carries a text inside it: its number,
  // else a short phrase of its label (that fits two lines in the band), else its stage number in a disc: no band shows an icon alone.
  const lw0 = land ? b.w - 610 : b.w - 700; const FW = land ? 520 : 640; const FMIN = land ? 200 : 240; const VS = land ? 30 : 44; const IS = land ? 20 : 24;
  const same = (a, z) => { const q = (t) => String(t || '').toLowerCase().replace(/\s+/g, ' ').replace(/[\s.,;:!?\u060C\u061B\u06D4]+$/, '').trim(); return !!q(a) && q(a) === q(z); };
  const inW = (top, bot) => bot + (top - bot) * 0.25 - VS * 1.1 - 46; const inO = { size: IS, weight: 700, color: '#fff', anchor: 'middle', maxLines: 2 };
  const side = (x) => shows(lw0, x.label, { size: land ? 21 : 24, weight: 600, maxLines: land ? 2 : 3 });
  const stages = keepShown((c.stages || []).slice(0, 4).map((x) => (same(x.label, c.problem) ? { ...x, label: '', full: x.label } : x)),
    (x) => (x.value ? !x.label || side(x) : !!x.label && side(x)));
  const n = Math.max(1, stages.length); const ics = distinctIcons(stages.map((x) => x.full || x.label));
  const cs = [P.blue, P.purple, P.pink, P.lava]; let s = ''; const free = [];
  const draw = (x, y, w, sh, minW, vs, ls, lx, lw, ml) => {
    const f = funnel(x, y, w, sh, stages, cs, { minW }); let p = f.svg;
    f.nodes.forEach((nd, i) => { const st = stages[i]; const mid = nd.y + nd.h / 2; const half = (nd.top + nd.bot) / 4;
      const il = nd.cx - nd.bot / 2 + 18 + vs * 1.1 + 12; const ir = il + inW(nd.top, nd.bot);
      const inner = st.value ? { svg: label(nd.cx + vs * 0.4, mid + vs * 0.36, st.value, { size: vs, weight: 800, color: '#fff', anchor: 'middle' }), whole: false }
        : !shows(ir - il, st.label, inO) ? { svg: badge((il + ir) / 2, mid, Math.max(20, vs * 0.6), String(i + 1), '#fff', cs[i % cs.length]), whole: false }
        : (() => { const d0 = textBlock.dropped; const t = textBlock((il + ir) / 2, 0, ir - il, st.label, inO); textBlock.dropped = d0; const tb = textBlock((il + ir) / 2, mid - t.h / 2 - IS * 0.1, ir - il, st.label, inO);
          return { svg: tb.svg, whole: tb.lines.join(' ') === String(st.label).replace(/\s+/g, ' ').trim() }; })();
      const sideT = st.label && !inner.whole ? leader(nd.cx + half + 8, mid, lx - 16, mid) + textBlock(lx, mid - ls * (ml > 1 ? 1.1 : 0.55), lw, st.label, { size: ls, weight: 600, color: P.ink, maxLines: ml }).svg : '';
      if (!sideT) free.push(mid);
      p += slot(icon(ics[i], nd.cx - nd.bot / 2 + 18, mid - vs * 0.55, vs * 1.1, '#fff', 2.2), inner.svg + sideT); });
    return p;
  };
  if (land) {
    const sh = (b.h - 20 - 10 * (n - 1)) / n;
    s += draw(b.x + 20, b.y + 10, 520, sh, 200, fitSize(stages.reduce((a, x) => (x.value.length > a.length ? x.value : a), '') || '0', 30, 120), 21, b.x + 610, b.x + b.w - b.x - 610, 2);
    // The room right of the funnel holds who acts and the data it reads, in the bands that carry no side label.
    const who = [c.who || c.sponsor, c.cadence && `decides ${String(c.cadence).toLowerCase()}`].filter(Boolean).join(' · ');
    const names = (c.tables || []).map(tableName); const data = names.length > 3 ? `${names.length} ${L0.tables}: ${names.slice(0, 3).join(', ')}` : names.join(', ');
    [['users', 'WHO ACTS', who, P.green], ['database', 'DATA IT READS', data, P.cyan], ['coin', 'SPONSOR', c.sponsor && c.sponsor !== c.who ? c.sponsor : '', P.amber]].filter((x) => x[2]).slice(0, free.length).forEach(([ic, tag, text, col], i) => {
      const my = free[i]; const x0 = b.x + 610;
      s += slot(iconDisc(ic, x0 + 22, my, 22, col), label(x0 + 58, my - 12, tag, { size: 20, weight: 700, color: P.grey }) + textBlock(x0 + 58, my + 4, b.x + b.w - x0 - 58, text, { size: 22, weight: 600, color: P.ink, maxLines: 2 }).svg); });
    return { svg: s };
  }
  // Two stages or fewer take taller bands, and the steps sit in the middle of the room the funnel leaves (never an empty band under it).
  const sh = Math.min(n >= 3 ? 130 : 200, (540 - 12 * (n - 1)) / n); const fe = b.y + 10 + n * sh + 12 * (n - 1);
  const ty = Math.round(Math.min(b.y + 612, fe + (b.y + b.h + 10 - fe - 120) / 2));
  s += draw(b.x + 10, b.y + 10, 640, sh, 240, fitSize(stages.reduce((a, x) => (x.value.length > a.length ? x.value : a), '') || '0', 44, 160), 24, b.x + 700, b.w - 700, 3);
  s += slot(tagline(b.x, ty, 'route', 'HOW IT WORKS', P.blue), chevronSteps(b.x, ty + 24, b.w, 84, c.steps, [P.cyan, P.blue, P.green, P.purple, P.amber], { size: 22, maxLines: 4 }).svg);
  return { svg: s };
}

// 8. Hub and spokes: a person asks, the central capability draws on the sources around it.
function hub(c, b, land, k) {
  // A spoke whose text does not show in its row goes with its icon; the others share the room.
  const sx0 = b.x + 850; const spokeML = (n) => (land ? (n <= 1 || 280 / (n - 1) >= 76 ? 3 : 2) : (170 / Math.max(1, Math.ceil(n / 2)) >= 56 ? 2 : 1));
  const spokes = keepShown(c.spokes || [], (t, n) => shows(land ? 1192 - sx0 - 40 : 520, t, { size: land ? 20 : 21, weight: 600, maxLines: spokeML(n) }), land ? 5 : 6);
  const ics = distinctIcons(spokes); const cs = [P.blue, P.green, P.amber, P.pink, P.purple, P.cyan];
  // The centre's name is the screen's, else (it does not show whole) the technique's.
  const centre = (w, size, maxLines) => [c.center, c.technique].find((t) => t && shows(w, t, { size, weight: 800, maxLines })) || '';
  const ask = c.steps[0] ? c.steps[0].label : c.problem; let s = '';
  if (land) {
    s += slot(callout(b.x, b.y, 300, 104, b.x + 100, b.y + 132, P.white, { r: 20, filter: 'sh' }) + icon('message', b.x + 16, b.y + 16, 28, P.lava, 2.2), textBlock(b.x + 54, b.y + 12, 234, ask, { size: 20, color: P.ink, maxLines: 3 }).svg);
    s += person(b.x + 100, b.y + 318, 186, P.lava);
    const hx = b.x + 520; const hy = b.y + 140; const sx = b.x + 850; let p = '';
    p += curve([b.x + 160, b.y + 200], [b.x + 260, b.y + 200], [hx - 180, hy], [hx - 100, hy], P.grey, 5, { head: 18 });
    const gap = spokes.length > 1 ? 280 / (spokes.length - 1) : 0;
    spokes.forEach((t, i) => { const y = b.y + 24 + i * gap; p += curve([hx + 92, hy], [hx + 200, hy], [sx - 140, y], [sx - 30, y], cs[i], 4, { head: 0 });
      p += slot(iconDisc(ics[i], sx, y, 26, cs[i]), textBlock(sx + 40, y - 22, 1192 - sx - 40, t, { size: 20, weight: 600, color: P.ink, maxLines: spokeML(spokes.length) }).svg); });
    // The centre disc goes with the capability's name under it.
    p += slot(`<circle cx="${hx}" cy="${hy}" r="92" fill="#fff" filter="url(#sh)"/>${iconDisc('brain', hx, hy, 70, P.ink)}`, textBlock(hx, b.y + 252, 320, centre(320, 21, 2), { size: 21, weight: 800, color: P.ink, anchor: 'middle', maxLines: 2 }).svg);
    s += `<g data-process="hub">${p}</g>`;
    return { svg: s };
  }
  s += person(b.x + 70, b.y + 220, 210, P.lava);
  const aq = textBlock(b.x + 236, 0, b.w - 276, ask, { size: 26, color: P.ink, maxLines: 3 }); const bh = Math.max(64, aq.h + 36);
  s += slot(`<rect x="${b.x + 160}" y="${b.y}" width="${b.w - 160}" height="${bh}" rx="24" fill="${P.white}" filter="url(#sh)"/>` + icon('message', b.x + 184, b.y + (bh - 36) / 2, 36, P.lava, 2.2), textBlock(b.x + 236, b.y + (bh - aq.h) / 2, b.w - 276, ask, { size: 26, color: P.ink, maxLines: 3 }).svg);
  // Each satellite's label is its numbered row under the wheel; the centre's is the capability's name over it.
  const n = spokes.length; const rows = Math.ceil(n / 2); const rh = 170 / Math.max(1, rows);
  const hs = hubSpokes(620, b.y + 440, 230, 'brain', spokes.map((t, i) => ({ icon: ics[i] })), cs, { start: -Math.PI / 2 + Math.PI / Math.max(1, n), hubR: 90, spokeR: 44,
    centre: textBlock(620, b.y + 160, 640, centre(640, 26, 1), { size: 26, weight: 800, color: P.ink, anchor: 'middle', maxLines: 1 }).svg,
    text: (i, nd) => { const x0 = b.x + (i % 2) * 580; const y0 = b.y + 730 + Math.floor(i / 2) * rh;
      return badge(+f1(nd.x + 34), +f1(nd.y - 34), 16, String(i + 1), P.ink) + badge(x0 + 18, y0 + 16, 16, String(i + 1), cs[i]) + textBlock(x0 + 48, y0 + 2, 520, spokes[i], { size: 21, weight: 600, color: P.ink, maxLines: spokeML(spokes.length) }).svg; } });
  s += hs.svg;
  return { svg: s };
}

// 9. Map with pins: the places the story is about, numbered, with the steps that choose them.
const PINS = [[0.22, 0.42], [0.55, 0.3], [0.8, 0.6], [0.38, 0.8], [0.66, 0.88]];
function map(c, b, land, k) {
  // A place whose text does not show in its row goes with its pin and icon; the others share the room.
  const placeOK = (t, n) => (land ? shows(b.w - 778, t, { size: 21, weight: 600, maxLines: 280 / Math.max(1, n) >= 56 ? 2 : 1 })
    : shows(484, t, { size: 22, weight: 600, maxLines: 170 / Math.max(1, Math.ceil(n / 2)) >= 60 ? 2 : 1 }));
  const places = keepShown(c.places || [], placeOK, land ? 4 : 5); const ics = distinctIcons(places, ['pin', 'route', 'target', 'flag', 'users']); const cs = [P.lava, P.blue, P.purple, P.amber, P.green]; let s = '';
  const field = (x, y, w, h, sz, id) => { const m = mapField(x, y, w, h, places.map((_, i) => [...PINS[i], cs[i], sz]), { id });
    let p = m.svg; const pts = m.pins.map((q) => [q.x, q.y]);
    if (pts.length > 1) p += `<g data-process="route"><path d="${spline(pts)}" stroke="${P.ink}" stroke-width="4" fill="none" stroke-dasharray="2 10" stroke-linecap="round"/></g>`;
    m.pins.forEach((q, i) => { p += badge(+f1(q.x), +f1(q.y - 18 * sz * 1.75), Math.round(13 * sz), String(i + 1), '#fff', cs[i]); });
    return p; };
  if (land) {
    s += field(b.x, b.y, 640, 330, 1.3, 'mapL');
    const per = (330 - 50) / Math.max(1, places.length); let rows = '';
    places.forEach((t, i) => { const y = b.y + 50 + i * per; rows += slot(badge(b.x + 706, y + 16, 16, String(i + 1), cs[i]) + icon(ics[i], b.x + 734, y + 2, 28, cs[i], 2), textBlock(b.x + 778, y + 2, b.w - 778, t, { size: 21, weight: 600, color: P.ink, maxLines: per >= 56 ? 2 : 1 }).svg); });
    s += slot(tagline(b.x + 690, b.y + 28, 'pin', 'THE PLACES', P.lava), rows);
    return { svg: s };
  }
  // The steps left for the row under the places, when one of them shows; else the map takes their room (never an empty band).
  const more = unused(c.steps, places); const d0 = textBlock.dropped; const hasMore = more.length > 0 && /<text/.test(miniFlow(b.x, 0, b.w, more, { r: 30, size: 20, maxLines: 2 })); textBlock.dropped = d0;
  const mh = hasMore ? 500 : 660;
  s += field(b.x, b.y, b.w, mh, 1.7, 'mapP');
  const rows = Math.ceil(places.length / 2); const rh = 170 / Math.max(1, rows); let list = '';
  places.forEach((t, i) => { const x0 = b.x + (i % 2) * 580; const y0 = b.y + mh + 52 + Math.floor(i / 2) * rh;
    list += slot(badge(x0 + 18, y0 + 16, 16, String(i + 1), cs[i]) + icon(ics[i], x0 + 44, y0 + 2, 28, cs[i], 2), textBlock(x0 + 84, y0 + 2, 484, t, { size: 22, weight: 600, color: P.ink, maxLines: rh >= 60 ? 2 : 1 }).svg); });
  s += slot(tagline(b.x, b.y + mh + 34, 'pin', 'THE PLACES', P.lava), list);
  if (hasMore) s += miniFlow(b.x, b.y + 744, b.w, more, { r: 30, size: 20, maxLines: 2 });
  return { svg: s };
}

// 10. Network clusters (a dark page): the groups found among linked entities, the new ones glowing.
function network(c, b, land, k) {
  // A card's text area: as many lines as the card holds (up to 3), so a long group keeps its whole phrase.
  const cardText = (w, h, size) => { const r = Math.min(32, Math.max(20, h * 0.28)); const tx = 2 * r + 28; return { r, tx, tw: w - tx - 20, ml: Math.max(2, Math.min(3, Math.floor((h - 6 - size) / (size * 1.22)) + 1)) }; };
  // The card size for n groups (portrait cards grow when no step is left for the footer).
  // Landscape cards share the column up to 110 px each (a taller card would be a half-empty box); the stack sits in the column's middle.
  const cardOf = (n, k) => (land ? { w: b.w - 720, h: Math.min(110, (330 - 10 * (n - 1)) / Math.max(1, n)), size: 20 } : { w: 562, h: 88 + (unused(c.steps, k).length ? 0 : 20), size: 22 });
  // A group whose text does not show in its card goes, card and icon too; the others re-flow.
  const groups = keepShown(c.groups || [], (t, n, k) => { const q = cardOf(n, k); const a = cardText(q.w, q.h, q.size); return shows(a.tw, t, { size: q.size, weight: 600, maxLines: a.ml }); }, 4);
  const ics = distinctIcons(groups, ['network', 'users', 'link', 'alert']); const cs = [P.cyan, P.lava, P.purple, P.amber]; let s = '';
  const card = (x, y, w, h, t, i, size) => { const { r, tx, ml } = cardText(w, h, size); return slot(`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="16" fill="#22364C"/>${iconDisc(ics[i], x + r + 14, y + h / 2, r, cs[i])}`, textBlock(x + tx, y + h / 2 - size * 0.55 * Math.min(wrap(t, w - tx - 20, size, 600).length, ml), w - tx - 20, t, { size, weight: 600, color: '#fff', maxLines: ml }).svg); };
  if (land) {
    s += '<g data-process="links">' + constellation([{ cx: b.x + 130, cy: b.y + 110, r: 80, n: 7, color: P.cyan }, { cx: b.x + 360, cy: b.y + 210, r: 88, n: 8, color: P.lava, hot: true }, { cx: b.x + 570, cy: b.y + 96, r: 66, n: 6, color: P.purple }, { cx: b.x + 600, cy: b.y + 262, r: 50, n: 5, color: P.amber, hot: true }], { bridges: [[0, 1], [1, 2], [1, 3]] }) + '</g>';
    if (c.count) s += `<circle cx="${b.x + 130}" cy="${b.y + 270}" r="44" fill="${P.lava}"/>` + label(b.x + 130, b.y + 282, c.count, { size: fitSize(c.count, 34, 70), weight: 800, color: '#fff', anchor: 'middle' });
    // A column with room over its cards names them.
    const ch = cardOf(groups.length).h; const sh = groups.length * (ch + 10) - 10; const room = groups.length && 330 - sh >= 60;
    const gy = room ? b.y + 44 + (286 - sh) / 2 : b.y + (330 - sh) / 2;
    const cards = groups.map((t, i) => card(b.x + 720, gy + i * (ch + 10), b.w - 720, ch, t, i, 20)).join('');
    s += room ? slot(tagline(b.x + 720, b.y + 28, 'network', 'THE GROUPS FOUND', P.cyan), cards) : cards;
    return { svg: s };
  }
  // With no step left to show, the picture and the cards share the space the steps would take.
  const more = unused(c.steps, groups); const dy = more.length ? 0 : 60; const cy0 = b.y + dy;
  s += '<g data-process="links">' + constellation([{ cx: b.x + 200, cy: cy0 + 140, r: 120, n: 8, color: P.cyan }, { cx: b.x + 560, cy: cy0 + 300, r: 130, n: 9, color: P.lava, hot: true }, { cx: b.x + 930, cy: cy0 + 130, r: 100, n: 7, color: P.purple }, { cx: b.x + 940, cy: cy0 + 380, r: 72, n: 6, color: P.amber, hot: true }], { bridges: [[0, 1], [1, 2], [1, 3]] }) + '</g>';
  if (c.count) s += `<circle cx="${b.x + 150}" cy="${cy0 + 390}" r="64" fill="${P.lava}"/>` + label(b.x + 150, cy0 + 406, c.count, { size: fitSize(c.count, 48, 100), weight: 800, color: '#fff', anchor: 'middle' });
  groups.forEach((t, i) => { s += card(b.x + (i % 2) * 582, b.y + 510 + 2 * dy + Math.floor(i / 2) * (100 + dy / 3), 562, 88 + dy / 3, t, i, 22); });
  if (more.length) s += chevronSteps(b.x, b.y + 726, b.w, 64, more, [P.cyan, P.purple, P.lava, P.amber, P.green], { size: 20, maxLines: 2, ink: '#DDE3EA' }).svg;
  return { svg: s };
}

// 11. Waterfall bridge: one change split into the drivers that explain it, an icon over every bar.
const amount = (v) => { const m = /([-−+])?\s*\$?\s*(\d[\d,]*(?:\.\d+)?)\s*([KMB])?/i.exec(String(v ?? '')); if (!m) return null; const n = parseFloat(m[2].replace(/,/g, '')) * ({ K: 1e3, M: 1e6, B: 1e9 }[(m[3] || '').toUpperCase()] || 1); return m[1] === '-' || m[1] === '−' ? -n : n; };
function waterfall(c, b, land, k) {
  const bars = (c.bars || []).slice(0, 5); const total = c.total; const nums = bars.map((x) => amount(x.value)); const numeric = nums.every((v) => v !== null) && bars.length >= 2;
  const vals = numeric ? nums : bars.map(() => -1); const tot = numeric ? (total && amount(total.value) !== null ? amount(total.value) : vals.reduce((a, v) => a + v, 0)) : vals.reduce((a, v) => a + v, 0);
  const cum = []; let run = 0; vals.forEach((v) => { cum.push([run, run + v]); run += v; });
  const all = [0, tot, ...cum.flat()]; const hi = Math.max(...all); const lo = Math.min(...all);
  const ics = [...distinctIcons(bars.map((x) => x.label)), 'flag']; const items = [...bars, { label: total ? total.label || 'Total' : 'Total', value: total ? total.value : '' }];
  const draw = (x0, x1, yT, yB, iy, ir, vs, ls, lml) => {
    const sw = (x1 - x0) / items.length; const bw = sw * 0.58; const Y = (v) => yT + ((hi - v) / Math.max(1e-9, hi - lo)) * (yB - yT); let p = '';
    p += `<path d="M${x0},${f1(Y(0))} L${x1},${f1(Y(0))}" stroke="${P.grey}" stroke-width="2" stroke-dasharray="4 6"/>`;
    items.forEach((it, i) => { const cx = x0 + sw * i + sw / 2; const isT = i === items.length - 1; const [a, z] = isT ? [0, tot] : cum[i];
      const top = Math.min(Y(a), Y(z)); const hgt = Math.max(4, Math.abs(Y(a) - Y(z))); const col = isT ? P.ink : (z < a ? P.red : P.green);
      p += `<rect x="${f1(cx - bw / 2)}" y="${f1(top)}" width="${f1(bw)}" height="${f1(hgt)}" rx="6" fill="${col}"/>`;
      if (!isT) p += `<path d="M${f1(cx + bw / 2)},${f1(Y(z))} L${f1(cx + sw - bw / 2)},${f1(Y(z))}" stroke="${P.grey}" stroke-width="2" stroke-dasharray="3 4"/>`;
      if (it.value) p += label(cx, top - 10, it.value, { size: vs, weight: 800, color: col, anchor: 'middle' });
      // The icon over a bar goes with the bar's name under it.
      p += slot(iconDisc(ics[i], cx, iy, ir, isT ? P.ink : col), textBlock(cx, yB + 16, sw - 14, it.label, { size: ls, weight: isT ? 800 : 600, color: P.ink, anchor: 'middle', maxLines: lml }).svg); });
    return `<g data-process="bridge" data-chart="waterfall">${p}</g>`;
  };
  if (land) return { svg: draw(b.x + 10, b.x + b.w - 10, b.y + 84, b.y + 224, b.y + 24, 20, 22, 20, 3) };
  let s = draw(b.x + 10, b.x + b.w - 10, b.y + 130, b.y + 520, b.y + 40, 28, 28, 22, 3);
  s += slot(tagline(b.x, b.y + 690, 'route', 'HOW IT WORKS', P.lava), chevronSteps(b.x, b.y + 714, b.w, 70, c.steps, [P.cyan, P.blue, P.green, P.purple, P.amber], { size: 20, maxLines: 3 }).svg);
  return { svg: s };
}

// 12. Balance and decision: the measured effect weighed on a scale, then the keep, change or stop fork.
const VERB = (o, fit = () => true) => (o.label && tidy(o.label).split(/\s+/).length <= 3 && fit(tidy(o.label)) ? tidy(o.label) : o.sign > 0 || /^\+/.test(o.value) ? 'Keep' : o.sign < 0 || /^-|^−/.test(o.value) ? 'Stop' : 'Review');
function balance(c, b, land, k) {
  const opts = (c.options || []).slice(0, 3).map((o) => ({ ...o, sign: o.sign ?? (/^-|^−/.test(o.value) ? -1 : /^\+/.test(o.value) ? 1 : 0) }));
  const [A, B] = [opts[0] || { label: '', value: '' }, opts[1] || { label: '', value: '' }];
  const va = Math.abs(amount(A.value) || 0); const vb = Math.abs(amount(B.value) || 0); const tilt = va === vb ? 0 : va > vb ? 0.12 : -0.12;
  const colOf = (o) => (o.sign > 0 ? P.green : o.sign < 0 ? P.red : P.amber);
  const scale = (px, py, half, baseY, panW, vs, ls, lw, lml) => {
    const ex = Math.cos(tilt) * half; const ey = Math.sin(tilt) * half; const L = [px - ex, py + ey]; const R = [px + ex, py - ey]; let p = '';
    p += `<path d="M${px},${py} L${px - half * 0.3},${baseY} L${px + half * 0.3},${baseY}Z" fill="${P.ink}"/><rect x="${f1(px - half * 0.45)}" y="${baseY}" width="${f1(half * 0.9)}" height="14" rx="7" fill="${P.ink}"/>`;
    p += `<path d="M${f1(L[0])},${f1(L[1])} L${f1(R[0])},${f1(R[1])}" stroke="${P.ink}" stroke-width="10" stroke-linecap="round"/><circle cx="${px}" cy="${py}" r="14" fill="${P.lava}"/>`;
    [[L, A], [R, B]].forEach(([e, o]) => { const pyb = e[1] + panW * 0.5; const col = colOf(o);
      p += `<path d="M${f1(e[0])},${f1(e[1])} L${f1(e[0] - panW / 2)},${f1(pyb)} M${f1(e[0])},${f1(e[1])} L${f1(e[0] + panW / 2)},${f1(pyb)}" stroke="${P.grey}" stroke-width="3"/>`;
      p += `<path d="M${f1(e[0] - panW / 2)},${f1(pyb)} Q${f1(e[0])},${f1(pyb + panW * 0.34)} ${f1(e[0] + panW / 2)},${f1(pyb)}Z" fill="${col}"/>`;
      if (o.value) p += label(e[0], pyb - 8, o.value, { size: vs, weight: 800, color: col, anchor: 'middle' });
      p += slot(iconDisc(o.sign < 0 ? 'trendDown' : 'trendUp', e[0], e[1] - vs * 1.2, vs * 0.6, col), textBlock(clamp(e[0], b.x + lw / 2, b.x + b.w - lw / 2), pyb + panW * 0.26, lw, o.label, { size: ls, weight: 600, color: P.ink, anchor: 'middle', maxLines: lml }).svg); });
    return `<g data-chart="balance">${p}</g>`;
  };
  // Each outcome's label is its verb and its value beside the hex.
  const split = (x, y, w, h, vs, ls) => decisionSplit(x, y, w, h, { icon: 'scale' }, opts.map((o) => ({ icon: o.sign > 0 ? 'check' : o.sign < 0 ? 'alert' : 'refresh' })), opts.map(colOf),
    (i, nd) => textBlock(nd.x + 72, nd.y - 4 - vs * 0.92, Math.max(120, 1200 - nd.x - 72), VERB(opts[i], (v) => measure(v, vs, 800) <= Math.max(120, 1200 - nd.x - 72)), { size: vs, weight: 800, color: nd.color, maxLines: 1 }).svg + (opts[i].value ? label(nd.x + 72, nd.y + ls + 6, opts[i].value, { size: ls, weight: 600, color: P.ink }) : '')).svg;
  if (land) {
    const s = scale(b.x + 300, b.y + 120, 170, b.y + 300, 150, 24, 20, 300, 3) + split(b.x + 630, b.y + 10, 360, 310, 24, 22);
    return { svg: s };
  }
  let s = scale(620, b.y + 150, 330, b.y + 440, 220, 34, 24, 420, 3);
  s += slot(tagline(b.x, b.y + 520, 'scale', 'THE DECISION', P.lava), split(b.x + 60, b.y + 540, 640, 340, 34, 26));
  return { svg: s };
}

funnelConcept.compact = true;
export const RENDER = { journey, cycle: cycleConcept, isometric, pictogram, beforeafter, timeline, funnel: funnelConcept, hub, map, network, waterfall, balance };

// One concept drawn for one content (contentFor) in one orientation.
export function drawConcept(concept, c, orient = 'landscape', o = {}) {
  const fn = RENDER[concept] || RENDER.isometric; const id = RENDER[concept] ? concept : 'isometric';
  const svg = page(c, orient === 'portrait' ? 'portrait' : 'landscape', id, fn, { logo: o.logo, labels: o.labels, url: o.url, dark: id === 'network' });
  drawConcept.empty = page.empty; return svg;
}
