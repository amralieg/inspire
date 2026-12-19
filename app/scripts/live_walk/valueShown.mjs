// REQ-594i: read the money a page shows and compare it with the same number from SQL. A text check that "no cap is named" proves nothing; this reads the number.
const UNIT = { '': 1, K: 1e3, M: 1e6, B: 1e9, T: 1e12 };
const MONEY = '(?:[$\\u20ac\\u00a3\\u00a5\\u20b9]|\\b[A-Z]{3}\\s)\\s?(\\d[\\d,]*(?:\\.(\\d+))?)\\s?([KMBT]?)\\b';
// "$24.5M" -> { amount: 24500000, tol: 50000 } (half of the last shown digit, so a rounded display still matches the exact SQL number).
export function parseMoney(text) {
  const m = new RegExp(MONEY).exec(String(text ?? ''));
  if (!m) return null;
  const scale = UNIT[m[3]];
  const amount = Number(m[1].replace(/,/g, '')) * scale;
  const decimals = m[2] ? m[2].length : 0;
  return { amount, tol: (0.5 / 10 ** decimals) * scale };
}
// Every money figure in a text, in order of appearance.
export const allMoney = (text) => [...String(text ?? '').matchAll(new RegExp(MONEY, 'g'))].map((x) => parseMoney(x[0])).filter(Boolean);
// The shown text equals the SQL amount to the shown precision. A clamp at 20M fails this for any SQL amount above 20M.
export function sameShown(shownText, sqlAmount) {
  const p = parseMoney(shownText);
  if (!p || !Number.isFinite(Number(sqlAmount))) return { ok: false, why: `cannot read a money figure from "${String(shownText).slice(0, 60)}" or SQL amount ${sqlAmount}` };
  const ok = Math.abs(p.amount - Number(sqlAmount)) <= p.tol + 1e-6;
  return { ok, shown: p.amount, sql: Number(sqlAmount), why: ok ? '' : `page shows ${p.amount}, SQL says ${sqlAmount}` };
}
// The row only proves "no cap" when the SQL number is itself above 20M.
export const CAP = 20e6;
export const aboveCap = (sqlAmount) => Number(sqlAmount) > CAP;
