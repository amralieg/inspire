// REQ-812: where each bubble's UC label goes on the value map. Beside the bubble first (above, below, right, left); when those are taken, further out on a
// leader line, the first spot clear of earlier labels and of every bubble. Pure, so a test can place a crowded cluster.
const HEIGHT = 17, GLYPH = 8.2; // REQ-812 (walk812e): the rendered bold 12px <text> box is ~8.2 px a glyph and ~16.5 px high; the placer reserves exactly that
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

// REQ-812: bubble size is the yearly value (area grows with it), never the feasibility. A use case with no value is the smallest bubble.
// Drawn radius is R_MAX*sqrt(v/max) so AREA is proportional to value; the 24 px click target is a separate transparent circle (hitRadius), never a bigger drawn radius.
export const R_MIN = 12, R_MAX = 26, R_NONE = 4; // R_MIN is the hit target (24 px); R_NONE the drawn hollow dot of a use case with no value
export const bubbleRadius = (amount, maxValue) => (amount > 0 && maxValue > 0 ? Math.sqrt(Math.min(1, amount / maxValue)) * R_MAX : R_NONE);
export const hitRadius = (r) => Math.max(r, R_MIN);

// REQ-812: x-axis ticks that never stack or touch: whole scores on the plot's own range, at least `gap` px apart; when fewer than two fit, the range ends and middle.
export function axisTicks(plot, width, gap = 40) {
  const a = plot.nx(0), b = plot.nx(1), at = (f) => (f - a) / (b - a || 1);
  const whole = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((s) => plot.nx(s) >= 0 && plot.nx(s) <= 1);
  const out = [];
  for (const s of whole) if (!out.length || (plot.nx(s) - plot.nx(out[out.length - 1])) * width >= gap) out.push(s);
  return out.length >= 2 ? out : [0, 0.5, 1].map((f) => Math.round(at(f) * 10) / 10);
}

/** circles: [{ no, t, cx, cy, r }]; returns [{ no, t, x, y, line }] with line = [x1, y1, x2, y2] when the label is off the bubble, else null. */
export function placeTags(circles, W, H, { leaders = false } = {}) {
  const bubbles = circles.map((o) => [o.cx - o.r, o.cy - o.r, o.cx + o.r, o.cy + o.r]);
  const taken = [];
  return circles.map((c) => {
    const w = c.t.length * GLYPH + 2;
    const box = (cx, cy) => [cx - w / 2, cy - HEIGHT / 2, cx + w / 2, cy + HEIGHT / 2];
    const near = [[c.cx, c.cy - c.r - 9], [c.cx, c.cy + c.r + 9], [c.cx + c.r + 2 + w / 2, c.cy], [c.cx - c.r - 2 - w / 2, c.cy]].map((p) => ({ b: box(p[0], p[1]), far: false }));
    // REQ-812 (walk812e): one candidate list, nearest first: rings round the bubble, then a grid over the whole chart, so a clear spot exists whenever the chart has room
    const far = [];
    for (const d of [20, 32, 46, 62]) for (let k = 0; k < 16; k++) { const a = (k * Math.PI) / 8; far.push({ b: box(c.cx + Math.cos(a) * (c.r + d), c.cy + Math.sin(a) * (c.r + d)), far: true }); }
    const grid = [];
    for (let gy = HEIGHT / 2; gy <= H - HEIGHT / 2; gy += HEIGHT / 2) for (let gx = w / 2; gx <= W - w / 2; gx += 8) grid.push({ b: box(gx, gy), far: true, d: Math.hypot(gx - c.cx, gy - c.cy) });
    far.push(...grid.sort((p, q) => p.d - q.d));
    const free = ({ b }) => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H && !taken.some((o) => hit(b, o)) && !bubbles.some((o) => hit(b, o));
    const inside = ({ b }) => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H;
    const cost = ({ b }) => taken.reduce((n, o) => n + (hit(b, o) ? (Math.min(b[2], o[2]) - Math.max(b[0], o[0])) * (Math.min(b[3], o[3]) - Math.max(b[1], o[1])) : 0), 0) * 100 + bubbles.reduce((n, o) => n + (hit(b, o) ? 1 : 0), 0);
    const all = leaders ? far : [...near, ...far];
    // no clear spot: the least-overlapping spot inside the plot (never a fixed first spot that sits on another label)
    const pick = all.find(free) || all.filter(inside).reduce((m, o) => (!m || cost(o) < cost(m) ? o : m), null) || all[0]; // leaders: every label stands off its bubble on a line
    taken.push(pick.b);
    const x = (pick.b[0] + pick.b[2]) / 2, y = (pick.b[1] + pick.b[3]) / 2 + 4.75; // baseline: the text box runs 13 px above it to 3.5 px below
    let line = null;
    if (pick.far || leaders) {
      const lx = (pick.b[0] + pick.b[2]) / 2, ly = (pick.b[1] + pick.b[3]) / 2, dx = lx - c.cx, dy = ly - c.cy, len = Math.hypot(dx, dy) || 1;
      line = [c.cx + (dx / len) * c.r, c.cy + (dy / len) * c.r, lx - (dx / len) * Math.min(w / 2, 10), ly - (dy / len) * 6];
    }
    return { no: c.no, t: c.t, x, y, line };
  });
}
