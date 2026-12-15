// REQ-812: where each bubble's UC label goes on the value map. Beside the bubble first (above, below, right, left); when those are taken, further out on a
// leader line, the first spot clear of earlier labels and of every bubble. Pure, so a test can place a crowded cluster.
const HEIGHT = 14, PAD = 1.5; // PAD: every label box is kept 1.5 px clear of the next, so a wider bold font than the 7.5 px per char model still leaves no two tag boxes touching
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
// A grid of boxes: `clear(b)` and `sum(b, f)` look only at the boxes that share a 40 px cell with b, so 600 bubbles place in tens of ms, not a scan of every box per spot (fixmerge8, REQ-806).
function boxGrid(list = []) {
  const cells = new Map(), CELL = 40;
  let stamp = 0;
  // visit every box in the cells b covers until f returns true; no key array per probe (CI ran the 600-tag case 2.4x slower than local)
  const each = (b, f) => {
    for (let i = Math.floor(b[0] / CELL), i2 = Math.floor(b[2] / CELL); i <= i2; i++) {
      for (let j = Math.floor(b[1] / CELL), j2 = Math.floor(b[3] / CELL); j <= j2; j++) {
        const c = cells.get(i * 100003 + j);
        if (c) for (let n = 0; n < c.length; n++) if (f(c[n])) return true;
      }
    }
    return false;
  };
  const add = (b) => {
    for (let i = Math.floor(b[0] / CELL), i2 = Math.floor(b[2] / CELL); i <= i2; i++) {
      for (let j = Math.floor(b[1] / CELL), j2 = Math.floor(b[3] / CELL); j <= j2; j++) {
        const k = i * 100003 + j;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(b);
      }
    }
  };
  list.forEach(add);
  return { add, clear: (b) => !each(b, (o) => hit(b, o)), sum: (b, f) => { let n = 0; stamp++; each(b, (o) => { if (o.q !== stamp) { o.q = stamp; if (hit(b, o)) n += f(o); } return false; }); return n; } };
}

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
  const bubbles = boxGrid(circles.map((o) => [o.cx - o.r, o.cy - o.r, o.cx + o.r, o.cy + o.r]));
  const taken = boxGrid();
  return circles.map((c) => {
    const w = c.t.length * 7.5 + 4;
    const box = (cx, cy) => [cx - w / 2 - PAD, cy - HEIGHT / 2 - PAD, cx + w / 2 + PAD, cy + HEIGHT / 2 + PAD];
    const near = [[c.cx, c.cy - c.r - 9], [c.cx, c.cy + c.r + 9], [c.cx + c.r + 2 + w / 2, c.cy], [c.cx - c.r - 2 - w / 2, c.cy]].map((p) => ({ b: box(p[0], p[1]), far: false }));
    const far = [];
    for (const d of leaders ? [20, 32, 46, 62, 80, 100, 122, 146] : [26, 42, 58, 76]) {
      for (let k = 0; k < 16; k++) { // REQ-812 (fix812d): 16 angles and rings out to 146 px, so a 42-bubble cluster still finds a clear spot
        const a = (k * Math.PI) / 8;
        far.push({ b: box(c.cx + Math.cos(a) * (c.r + d), c.cy + Math.sin(a) * (c.r + d)), far: true });
      }
    }
    const free = ({ b }) => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H && taken.clear(b) && bubbles.clear(b);
    const inside = ({ b }) => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H;
    const cost = ({ b }) => taken.sum(b, (o) => (Math.min(b[2], o[2]) - Math.max(b[0], o[0])) * (Math.min(b[3], o[3]) - Math.max(b[1], o[1]))) * 100 + bubbles.sum(b, () => 1);
    const all = leaders ? far : [...near, ...far];
    // no clear spot: the least-overlapping spot inside the plot (never a fixed first spot that sits on another label)
    // each spot's cost is summed once (the reduce summed the running best again at every step); the first lowest still wins
    const cheapest = () => { let m = null, mc = Infinity; for (const o of all) if (inside(o)) { const oc = cost(o); if (!m || oc < mc) { m = o; mc = oc; } } return m; };
    const pick = all.find(free) || cheapest() || all[0]; // leaders: every label stands off its bubble on a line
    taken.add(pick.b);
    const x = (pick.b[0] + pick.b[2]) / 2, y = pick.b[3] - PAD - 2;
    let line = null;
    if (pick.far || leaders) {
      const lx = (pick.b[0] + pick.b[2]) / 2, ly = (pick.b[1] + pick.b[3]) / 2, dx = lx - c.cx, dy = ly - c.cy, len = Math.hypot(dx, dy) || 1;
      line = [c.cx + (dx / len) * c.r, c.cy + (dy / len) * c.r, lx - (dx / len) * Math.min(w / 2, 10), ly - (dy / len) * 6];
    }
    return { no: c.no, t: c.t, x, y, line };
  });
}
