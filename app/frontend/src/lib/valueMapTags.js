// REQ-812: where each bubble's UC label goes on the value map. Beside the bubble first (above, below, right, left); when those are taken, further out on a
// leader line, the first spot clear of earlier labels and of every bubble. Pure, so a test can place a crowded cluster.
const HEIGHT = 14;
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

// REQ-806: a grid of boxes so a label tests only the boxes in its own cells, not every earlier label and bubble (600 bubbles took seconds). Same answer as scanning them all.
const CELL = 48;
const cellsOf = (b) => { const out = []; for (let i = Math.floor(b[0] / CELL); i <= Math.floor(b[2] / CELL); i++) for (let j = Math.floor(b[1] / CELL); j <= Math.floor(b[3] / CELL); j++) out.push(`${i},${j}`); return out; };
function boxGrid() {
  const cells = new Map();
  return {
    add(b) { for (const k of cellsOf(b)) { const l = cells.get(k); if (l) l.push(b); else cells.set(k, [b]); } },
    hits(b) { for (const k of cellsOf(b)) { const l = cells.get(k); if (l && l.some((o) => hit(b, o))) return true; } return false; },
  };
}

/** circles: [{ no, t, cx, cy, r }]; returns [{ no, t, x, y, line }] with line = [x1, y1, x2, y2] when the label is off the bubble, else null. */
// REQ-1123: `measure(text)` is the label's width in the font it is drawn in (canvas measureText); without it the width is a 7.5 px per character estimate.
export const estimateWidth = (t) => t.length * 7.5;
// REQ-1204: `avoid` is a list of [x1, y1, x2, y2] boxes (the tier names on the left axis) no label may cover.
export function placeTags(circles, W, H, { leaders = false, measure = estimateWidth, avoid = [] } = {}) {
  const bubbles = circles.map((o) => [o.cx - o.r, o.cy - o.r, o.cx + o.r, o.cy + o.r]);
  const grid = boxGrid();
  for (const b of bubbles) grid.add(b);
  for (const b of avoid) grid.add(b);
  return circles.map((c) => {
    const w = measure(c.t) + 4;
    const box = (cx, cy) => [cx - w / 2, cy - HEIGHT / 2, cx + w / 2, cy + HEIGHT / 2];
    const near = [[c.cx, c.cy - c.r - 9], [c.cx, c.cy + c.r + 9], [c.cx + c.r + 2 + w / 2, c.cy], [c.cx - c.r - 2 - w / 2, c.cy]].map((p) => ({ b: box(p[0], p[1]), far: false }));
    const far = [];
    for (const d of leaders ? [20, 32, 46, 62, 80] : [26, 42, 58, 76]) {
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        far.push({ b: box(c.cx + Math.cos(a) * (c.r + d), c.cy + Math.sin(a) * (c.r + d)), far: true });
      }
    }
    const free = ({ b }) => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H && !grid.hits(b);
    const pick = (leaders ? far.find(free) : near.find(free) || far.find(free)) || (leaders ? far[0] : near[0]); // leaders: every label stands off its bubble on a line
    grid.add(pick.b);
    const x = (pick.b[0] + pick.b[2]) / 2, y = pick.b[3] - 2;
    let line = null;
    if (pick.far || leaders) {
      const lx = (pick.b[0] + pick.b[2]) / 2, ly = (pick.b[1] + pick.b[3]) / 2, dx = lx - c.cx, dy = ly - c.cy, len = Math.hypot(dx, dy) || 1;
      line = [c.cx + (dx / len) * c.r, c.cy + (dy / len) * c.r, lx - (dx / len) * Math.min(w / 2, 10), ly - (dy / len) * 6];
    }
    return { no: c.no, t: c.t, x, y, line };
  });
}
