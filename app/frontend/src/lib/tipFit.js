export const PAD = 14;

export function fitTip(text, measure, maxWidth) {
  const room = maxWidth - PAD;
  if (measure(text) <= room) return { text, width: Math.ceil(measure(text)) + PAD };
  let lo = 0, hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(`${text.slice(0, mid)}…`) <= room) lo = mid; else hi = mid - 1;
  }
  const out = `${text.slice(0, lo)}…`;
  return { text: out, width: Math.ceil(measure(out)) + PAD };
}

export function canvasMeasure(font) {
  const ctx = typeof document !== 'undefined' ? document.createElement('canvas').getContext?.('2d') : null;
  if (!ctx) return (s) => s.length * 6.4;
  ctx.font = font;
  return (s) => ctx.measureText(s).width;
}
