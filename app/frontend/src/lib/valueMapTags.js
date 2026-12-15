// REQ-812: where each bubble's UC label goes on the value map. Beside the bubble first (above, below, right, left); when those are taken, further out on a
// leader line, the first spot clear of earlier labels and of every bubble. Pure, so a test can place a crowded cluster.
const HEIGHT = 18, LABEL_EM = 9.2;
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

/** circles: [{ no, t, cx, cy, r, w? }] (w: measured text width); returns [{ no, t, x, y, line }] with line = [x1, y1, x2, y2] when the label is off the bubble, else null. */
/** REQ-812: the width of a bold 12px label in the font the chart really draws (a runner's fallback sans can be wider than any constant); 0 when it cannot be measured. */
export function measureLabel(text, family) {
  try {
    const ctx = (measureLabel.cv ||= document.createElement('canvas')).getContext('2d');
    ctx.font = `700 12px ${family || 'sans-serif'}`;
    return ctx.measureText(text).width;
  } catch { return 0; }
}

export function placeTags(circles, W, H, { leaders = false } = {}) {
  const bubbles = circles.map((o) => [o.cx - o.r, o.cy - o.r, o.cx + o.r, o.cy + o.r]);
  const taken = [];
  return circles.map((c) => {
    const w = (c.w > 0 ? c.w : c.t.length * LABEL_EM) + 6; // c.w is the label's measured width in the font the browser really draws; else the widest bold 12px sans (DejaVu on a serverless runner) is ~8.8 px per "UC" digit; a narrower guess let tags touch there
    const box = (cx, cy) => [cx - w / 2, cy - HEIGHT / 2, cx + w / 2, cy + HEIGHT / 2];
    const near = [[c.cx, c.cy - c.r - 11], [c.cx, c.cy + c.r + 11], [c.cx + c.r + 2 + w / 2, c.cy], [c.cx - c.r - 2 - w / 2, c.cy]].map((p) => ({ b: box(p[0], p[1]), far: false }));
    const far = [];
    // Rings go as far out as the chart is tall, so a cluster of any size finds a free spot before the fallback; the first free ring wins.
    const rings = leaders ? [20, 32, 46, 62, 80] : [26, 42, 58, 76];
    for (let d = rings[rings.length - 1] + 14; d <= H; d += 14) rings.push(d);
    for (const d of rings) {
      const n = d > 80 ? 24 : 12;
      for (let k = 0; k < n; k++) {
        const a = (k * 2 * Math.PI) / n;
        far.push({ b: box(c.cx + Math.cos(a) * (c.r + d), c.cy + Math.sin(a) * (c.r + d)), far: true });
      }
    }
    const free = ({ b }) => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H && !taken.some((o) => hit(b, o)) && !bubbles.some((o) => hit(b, o));
    const pick = (leaders ? far.find(free) : near.find(free) || far.find(free)) || (leaders ? far[0] : near[0]); // leaders: every label stands off its bubble on a line
    taken.push(pick.b);
    const x = (pick.b[0] + pick.b[2]) / 2, y = (pick.b[1] + pick.b[3]) / 2 + 5; // baseline: the drawn text (13 above, 3.5 below) sits inside the 18 px box
    let line = null;
    if (pick.far || leaders) {
      const lx = (pick.b[0] + pick.b[2]) / 2, ly = (pick.b[1] + pick.b[3]) / 2, dx = lx - c.cx, dy = ly - c.cy, len = Math.hypot(dx, dy) || 1;
      line = [c.cx + (dx / len) * c.r, c.cy + (dy / len) * c.r, lx - (dx / len) * Math.min(w / 2, 10), ly - (dy / len) * 6];
    }
    return { no: c.no, t: c.t, x, y, line };
  });
}
