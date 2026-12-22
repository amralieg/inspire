export function parseAmount(text) {
  const clean = String(text ?? '').trim().replace(/(?<=\d),(?=\d{3}(\D|$))/g, '').replace(/\s+/g, '');
  if (!/^\d*\.?\d+$|^\d+\.$/.test(clean)) return NaN;
  const amount = Number(clean);
  return Number.isFinite(amount) ? amount : NaN;
}
