// REQ-812: where each bubble's UC label goes on the value map. Beside the bubble first (above, below, right, left); when those are taken, further out on a
// leader line, the first spot clear of earlier labels and of every bubble. Pure, so a test can place a crowded cluster.
const HEIGHT = 14;
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

/** circles: [{ no, t, cx, cy, r }]; returns [{ no, t, x, y, line }] with line = [x1, y1, x2, y2] when the label is off the bubble, else null. */
export function placeTags(circles, W, H) {
  const bubbles = circles.map((o) => [o.cx - o.r, o.cy - o.r, o.cx + o.r, o.cy + o.r]);
  const taken = [];
  return circles.map((c) => {
    const w = c.t.length * 7.5 + 4;
    const box = (cx, cy) => [cx - w / 2, cy - HEIGHT / 2, cx + w / 2, cy + HEIGHT / 2];
    const near = [[c.cx, c.cy - c.r - 9], [c.cx, c.cy + c.r + 9], [c.cx + c.r + 2 + w / 2, c.cy], [c.cx - c.r - 2 - w / 2, c.cy]].map((p) => ({ b: box(p[0], p[1]), far: false }));
    const far = [];
    for (const d of [26, 42, 58, 76]) {
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        far.push({ b: box(c.cx + Math.cos(a) * (c.r + d), c.cy + Math.sin(a) * (c.r + d)), far: true });
      }
    }
    const free = ({ b }) => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H && !taken.some((o) => hit(b, o)) && !bubbles.some((o) => hit(b, o));
    const pick = near.find(free) || far.find(free) || near[0];
    taken.push(pick.b);
    const x = (pick.b[0] + pick.b[2]) / 2, y = pick.b[3] - 2;
    let line = null;
    if (pick.far) {
      const lx = (pick.b[0] + pick.b[2]) / 2, ly = (pick.b[1] + pick.b[3]) / 2, dx = lx - c.cx, dy = ly - c.cy, len = Math.hypot(dx, dy) || 1;
      line = [c.cx + (dx / len) * c.r, c.cy + (dy / len) * c.r, lx - (dx / len) * Math.min(w / 2, 10), ly - (dy / len) * 6];
    }
    return { no: c.no, t: c.t, x, y, line };
  });
}
