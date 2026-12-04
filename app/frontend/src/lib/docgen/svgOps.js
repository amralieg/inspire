// REQ-666 (c32_pdf1): an SVG string as PDF drawing operations, so a chart or an infographic page is shapes and real text in the PDF and not a picture.
// svgToOps(svg, { x, y }) returns { w, h, ops } in px, y down, for pdfDoc.pdfFromVectorPages: 'path' (a PDF path string, fill, stroke), 'clip' and 'unclip',
// 'runs' (one line of text: pieces drawn one after the other, anchor start, middle or end) and 'image' (an <image>, drawn by the caller: the only picture).
// Read: g, svg, a, rect, circle, ellipse, line, polyline, polygon, path (all commands), text and tspan, linear and radial gradients (their first colour),
// clip-path to a rectangle, opacity, translate, scale, matrix and rotate. Shadows (filter) are not drawn. Pure string work: no DOM, so a test runs it in node.
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const dec = (s) => s.replace(/&(#x?[0-9a-f]+|\w+);/gi, (a, e) => (e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENT[e] ?? a));
const num = (n) => +Number(n).toFixed(2);

function parse(svg) {
  const root = { kids: [] }; const stack = [root];
  for (const m of svg.matchAll(/<!--[\s\S]*?-->|<(\/?)([\w:.-]+)((?:\s+[\w:.-]+="[^"]*")*)\s*(\/?)>|([^<]+)/g)) {
    const top = stack[stack.length - 1];
    if (m[5] !== undefined) { if (top.tag) top.kids.push({ text: dec(m[5]) }); continue; }
    if (!m[2]) continue;
    if (m[1]) { if (stack.length > 1) stack.pop(); continue; }
    const a = {}; for (const x of m[3].matchAll(/([\w:.-]+)="([^"]*)"/g)) a[x[1].replace(/^xlink:/, '')] = dec(x[2]);
    const node = { tag: m[2], a, kids: [] }; top.kids.push(node);
    if (!m[4]) stack.push(node);
  }
  return root.kids.find((k) => k.tag === 'svg');
}

const mul = (p, q) => [p[0] * q[0] + p[2] * q[1], p[1] * q[0] + p[3] * q[1], p[0] * q[2] + p[2] * q[3], p[1] * q[2] + p[3] * q[3], p[0] * q[4] + p[2] * q[5] + p[4], p[1] * q[4] + p[3] * q[5] + p[5]];
function matrixOf(t) {
  let m = [1, 0, 0, 1, 0, 0];
  for (const f of String(t || '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const v = f[2].split(/[\s,]+/).filter(Boolean).map(Number);
    const k = f[1] === 'translate' ? [1, 0, 0, 1, v[0], v[1] || 0] : f[1] === 'scale' ? [v[0], 0, 0, v[1] ?? v[0], 0, 0] : f[1] === 'matrix' ? v
      : f[1] === 'rotate' ? (() => { const r = (v[0] * Math.PI) / 180; const [c, s, cx, cy] = [Math.cos(r), Math.sin(r), v[1] || 0, v[2] || 0]; return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy]; })() : null;
    if (k) m = mul(m, k);
  }
  return m;
}

const NAMED = { white: '#ffffff', black: '#000000' };
function rgbaOf(v, a = 1) {
  v = NAMED[v] || v;
  let m = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(v);
  if (m) { const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1]; return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16), a }; }
  m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+))?/.exec(v);
  return m ? { r: Math.round(+m[1]), g: Math.round(+m[2]), b: Math.round(+m[3]), a: a * (m[4] === undefined ? 1 : +m[4]) } : null;
}

// A path's data as PDF path operators in the page's px, each point mapped through m. Arcs become curves.
function pathOps(d, m) {
  const P = (x, y) => `${num(m[0] * x + m[2] * y + m[4])} ${num(m[1] * x + m[3] * y + m[5])}`;
  const arc = (a) => { const o = []; for (let k = 0, j = 0; ; k += 1) { const r = k % 7 === 3 || k % 7 === 4 ? /[\s,]*([01])/y : /[\s,]*(-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?)/iy; r.lastIndex = j; const q = r.exec(a); if (!q) break; o.push(q[1]); j = r.lastIndex; } return o.join(' '); }; // an arc's two flags are one digit each and may touch the next number ("a2 2 0 012-2")
  const t = [...String(d).replace(/([aA])([^a-zA-Z]*)/g, (_, c, a) => `${c} ${arc(a)} `).matchAll(/([a-zA-Z])|(-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?)/gi)].map((x) => x[1] || +x[2]);
  let out = ''; let i = 0; let c = ''; let x = 0; let y = 0; let sx = 0; let sy = 0; let qx = 0; let qy = 0; let prev = '';
  const n = () => t[i++];
  const cubic = (a, b, c2, d2, e, f) => { out += `${P(a, b)} ${P(c2, d2)} ${P(e, f)} c `; qx = c2; qy = d2; x = e; y = f; };
  while (i < t.length) {
    if (typeof t[i] === 'string') c = t[i++]; else if (c === 'M') c = 'L'; else if (c === 'm') c = 'l';
    const rel = c === c.toLowerCase(); const [ox, oy] = rel ? [x, y] : [0, 0]; const u = c.toUpperCase();
    if (u === 'Z') { out += 'h '; x = sx; y = sy; } else if (u === 'M') { x = ox + n(); y = oy + n(); sx = x; sy = y; out += `${P(x, y)} m `; } else if (u === 'L') { x = ox + n(); y = oy + n(); out += `${P(x, y)} l `; } else if (u === 'H') { x = (rel ? x : 0) + n(); out += `${P(x, y)} l `; } else if (u === 'V') { y = (rel ? y : 0) + n(); out += `${P(x, y)} l `; } else if (u === 'C') { const a = ox + n(); const b = oy + n(); const c2 = ox + n(); const d2 = oy + n(); cubic(a, b, c2, d2, ox + n(), oy + n()); } else if (u === 'S') {
      const [a, b] = 'CS'.includes(prev) ? [2 * x - qx, 2 * y - qy] : [x, y]; const c2 = ox + n(); const d2 = oy + n(); cubic(a, b, c2, d2, ox + n(), oy + n());
    } else if (u === 'Q' || u === 'T') {
      let a; let b; if (u === 'Q') { a = ox + n(); b = oy + n(); } else [a, b] = 'QT'.includes(prev) ? [2 * x - qx, 2 * y - qy] : [x, y];
      const e = ox + n(); const f = oy + n(); const [x0, y0] = [x, y]; cubic(x0 + (2 / 3) * (a - x0), y0 + (2 / 3) * (b - y0), e + (2 / 3) * (a - e), f + (2 / 3) * (b - f), e, f); qx = a; qy = b;
    } else if (u === 'A') {
      let rx = Math.abs(n()); let ry = Math.abs(n()); const phi = (n() * Math.PI) / 180; const fa = n(); const fs = n(); const ex = ox + n(); const ey = oy + n();
      const [cp, sp] = [Math.cos(phi), Math.sin(phi)]; const dx = (x - ex) / 2; const dy = (y - ey) / 2; const x1 = cp * dx + sp * dy; const y1 = -sp * dx + cp * dy;
      if (!rx || !ry || (x === ex && y === ey)) { out += `${P(ex, ey)} l `; x = ex; y = ey; prev = u; continue; }
      const lam = (x1 / rx) ** 2 + (y1 / ry) ** 2; if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
      const k = (fa === fs ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1) / (rx * rx * y1 * y1 + ry * ry * x1 * x1)));
      const cx1 = (k * rx * y1) / ry; const cy1 = (-k * ry * x1) / rx; const cx = cp * cx1 - sp * cy1 + (x + ex) / 2; const cy = sp * cx1 + cp * cy1 + (y + ey) / 2;
      const ang = (ux, uy, vx, vy) => Math.atan2(ux * vy - uy * vx, ux * vx + uy * vy);
      const th = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry); let dth = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry);
      if (!fs && dth > 0) dth -= 2 * Math.PI; else if (fs && dth < 0) dth += 2 * Math.PI;
      const segs = Math.ceil(Math.abs(dth) / (Math.PI / 2) - 1e-9); const step = dth / segs; const kk = (4 / 3) * Math.tan(step / 4);
      const at = (a2) => [cx + rx * Math.cos(a2) * cp - ry * Math.sin(a2) * sp, cy + rx * Math.cos(a2) * sp + ry * Math.sin(a2) * cp];
      const dv = (a2) => [-rx * Math.sin(a2) * cp - ry * Math.cos(a2) * sp, -rx * Math.sin(a2) * sp + ry * Math.cos(a2) * cp];
      for (let s = 0; s < segs; s += 1) {
        const a1 = th + s * step; const a2 = a1 + step; const [p1x, p1y] = at(a1); const [p2x, p2y] = at(a2); const [d1x, d1y] = dv(a1); const [d2x, d2y] = dv(a2);
        out += `${P(p1x + kk * d1x, p1y + kk * d1y)} ${P(p2x - kk * d2x, p2y - kk * d2y)} ${P(s === segs - 1 ? ex : p2x, s === segs - 1 ? ey : p2y)} c `;
      }
      x = ex; y = ey;
    } else break;
    prev = u;
  }
  return out.trim();
}

const rectD = (x, y, w, h, rx, ry) => {
  rx = Math.min(rx, w / 2); ry = Math.min(ry, h / 2);
  return rx > 0 && ry > 0 ? `M${x + rx} ${y}H${x + w - rx}A${rx} ${ry} 0 0 1 ${x + w} ${y + ry}V${y + h - ry}A${rx} ${ry} 0 0 1 ${x + w - rx} ${y + h}H${x + rx}A${rx} ${ry} 0 0 1 ${x} ${y + h - ry}V${y + ry}A${rx} ${ry} 0 0 1 ${x + rx} ${y}Z` : `M${x} ${y}H${x + w}V${y + h}H${x}Z`;
};
const ellipseD = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
const INHERIT = ['fill', 'stroke', 'stroke-width', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'fill-opacity', 'stroke-opacity', 'font-size', 'font-weight', 'font-style', 'font-family', 'text-anchor', 'letter-spacing'];

export function svgToOps(svg, { x = 0, y = 0 } = {}) {
  const root = parse(svg);
  if (!root) return { w: 0, h: 0, ops: [] };
  const defs = {}; const clips = {};
  const find = (n) => { if (/^(linear|radial)Gradient$/.test(n.tag)) { const s = n.kids.find((k) => k.tag === 'stop'); if (n.a.id && s) defs[n.a.id] = s.a; } else if (n.tag === 'clipPath' && n.a.id) clips[n.a.id] = n.kids.find((k) => k.tag === 'rect'); n.kids?.forEach(find); };
  find(root);
  const ops = []; const skip = new Set(['defs', 'clipPath', 'linearGradient', 'radialGradient', 'filter', 'style', 'title', 'desc', 'mask', 'foreignObject']);
  const paint = (v, a) => { if (!v || v === 'none') return null; const g = /^url\(#([^)]+)\)/.exec(v); return g ? (defs[g[1]] ? rgbaOf(defs[g[1]]['stop-color'] || '#000', a * (defs[g[1]]['stop-opacity'] === undefined ? 1 : +defs[g[1]]['stop-opacity'])) : null) : rgbaOf(v, a); };

  const draw = (n, st) => {
    if (n.text !== undefined || skip.has(n.tag)) return;
    const a = n.a; const s = { ...st };
    for (const k of INHERIT) if (a[k] !== undefined) s[k] = a[k];
    if (a.opacity !== undefined) s.op = st.op * (+a.opacity);
    if (n.tag === 'svg' && n !== root) {
      const [vx, vy, vw, vh] = (a.viewBox || '').split(/[\s,]+/).map(Number); const w = parseFloat(a.width); const h = parseFloat(a.height);
      let k = [1, 0, 0, 1, parseFloat(a.x) || 0, parseFloat(a.y) || 0];
      if (vw && vh && w && h) { const none = /none/.test(a.preserveAspectRatio || ''); const sx = w / vw; const sy = h / vh; const f = none ? null : Math.min(sx, sy); k = mul(k, [f || sx, 0, 0, f || sy, none ? -vx * sx : (w - vw * f) / 2 - vx * f, none ? -vy * sy : (h - vh * f) / 2 - vy * f]); }
      s.m = mul(st.m, k);
    } else if (a.transform) s.m = mul(st.m, matrixOf(a.transform));
    const m = s.m; const scale = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
    const f = (v) => parseFloat(v) || 0;
    const shape = (d, fillable = true) => {
      const fill = fillable ? paint(s.fill ?? '#000000', s.op * (s['fill-opacity'] === undefined ? 1 : +s['fill-opacity'])) : null;
      const color = paint(s.stroke, s.op * (s['stroke-opacity'] === undefined ? 1 : +s['stroke-opacity'])); const sw = f(s['stroke-width'] ?? 1) * scale;
      const dash = (s['stroke-dasharray'] || '').split(/[\s,]+/).filter(Boolean).map((v) => num(f(v) * scale)).join(' ');
      const path = pathOps(d, m);
      if (path && (fill || (color && sw > 0))) ops.push({ t: 'path', d: path, fill, stroke: color && sw > 0 ? { w: sw, color, cap: { round: 1, square: 2 }[s['stroke-linecap']] || 0, join: { round: 1, bevel: 2 }[s['stroke-linejoin']] || 0, dash: dash && !/^0( 0)*$/.test(dash) ? dash : '' } : null });
    };
    const clip = n.tag === 'g' && /^url\(#([^)]+)\)/.exec(a['clip-path'] || '');
    const c = clip && clips[clip[1]];
    if (c) ops.push({ t: 'clip', d: pathOps(rectD(f(c.a.x), f(c.a.y), f(c.a.width), f(c.a.height), 0, 0), m) });
    if (n.tag === 'rect') { if (f(a.width) > 0 && f(a.height) > 0) shape(rectD(f(a.x), f(a.y), f(a.width), f(a.height), f(a.rx ?? a.ry), f(a.ry ?? a.rx))); } else if (n.tag === 'circle') shape(ellipseD(f(a.cx), f(a.cy), f(a.r), f(a.r))); else if (n.tag === 'ellipse') shape(ellipseD(f(a.cx), f(a.cy), f(a.rx), f(a.ry))); else if (n.tag === 'line') shape(`M${f(a.x1)} ${f(a.y1)}L${f(a.x2)} ${f(a.y2)}`, false); else if (n.tag === 'polyline' || n.tag === 'polygon') shape(`M${a.points}${n.tag === 'polygon' ? 'Z' : ''}`.replace(/(\d)[\s,]+(?=-?[\d.])/g, '$1 ').replace(/^M(\S+ \S+) /, 'M$1L'), n.tag === 'polygon'); else if (n.tag === 'path') shape(a.d || ''); else if (n.tag === 'image' && a.href) {
      const w = f(a.width) * m[0]; const h = f(a.height) * m[3]; const px = m[0] * f(a.x) + m[4]; const py = m[3] * f(a.y) + m[5];
      ops.push({ t: 'image', x: px, y: py, w, h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w)}" height="${Math.round(h)}" viewBox="0 0 ${num(f(a.width))} ${num(f(a.height))}"><image href="${a.href.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}" width="${num(f(a.width))}" height="${num(f(a.height))}" preserveAspectRatio="${a.preserveAspectRatio || 'xMidYMid meet'}"/></svg>` });
    } else if (n.tag === 'text') {
      const size = f(s['font-size'] ?? 16) * scale; const color = paint(s.fill ?? '#000000', s.op * (s['fill-opacity'] === undefined ? 1 : +s['fill-opacity']));
      const lines = []; let cx = f(a.x); let cy = f(a.y); let line = null;
      const run = (text, bold, at) => {
        if (!line || at) { cx = at?.x ?? cx; cy = (at?.y ?? cy) + (at?.dy || 0); line = { x: cx, y: cy, anchor: at?.anchor, runs: [] }; lines.push(line); }
        if (text) line.runs.push({ text: text.replace(/\s+/g, ' '), bold });
      };
      const bold = (v) => v === 'bold' || (parseInt(v, 10) || 400) >= 600;
      const walk = (node, b, anchor) => {
        for (const k of node.kids) {
          if (k.text !== undefined) run(k.text, b, null);
          else if (k.tag === 'tspan') {
            const own = k.a.x !== undefined || k.a.y !== undefined || k.a.dy !== undefined;
            const kb = k.a['font-weight'] !== undefined ? bold(k.a['font-weight']) : b;
            if (own) { run('', kb, { x: k.a.x !== undefined ? f(k.a.x) : undefined, y: k.a.y !== undefined ? f(k.a.y) : undefined, dy: f(k.a.dy), anchor: k.a['text-anchor'] || anchor }); }
            walk(k, kb, anchor);
          }
        }
      };
      walk(n, bold(s['font-weight']), s['text-anchor']);
      for (const l of lines) {
        const runs = l.runs.map((r) => ({ ...r })); if (!runs.length) continue;
        runs[0].text = runs[0].text.replace(/^\s+/, ''); runs[runs.length - 1].text = runs[runs.length - 1].text.replace(/\s+$/, '');
        if (color && color.a > 0) ops.push({ t: 'runs', x: m[0] * l.x + m[2] * l.y + m[4], y: m[1] * l.x + m[3] * l.y + m[5], size, runs, anchor: l.anchor || s['text-anchor'] || 'start', color, italic: s['font-style'] === 'italic', serif: /^["']?(fraunces|georgia|times)/i.test(s['font-family'] || ''), spacing: f(s['letter-spacing']) * scale });
      }
    }
    if (!['text', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon', 'path', 'image'].includes(n.tag)) n.kids.forEach((k) => draw(k, s));
    if (c) ops.push({ t: 'unclip' });
  };
  const w = parseFloat(root.a.width) || 0; const h = parseFloat(root.a.height) || 0;
  draw(root, { m: [1, 0, 0, 1, x, y], op: 1, fill: '#000000' });
  return { w, h, ops };
}
