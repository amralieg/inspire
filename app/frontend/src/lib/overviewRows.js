export const OVERVIEW_PAGE = 100;

export function rowWindow(rows, limit = OVERVIEW_PAGE) {
  const list = Array.isArray(rows) ? rows : [];
  const n = Math.max(OVERVIEW_PAGE, Number(limit) || 0);
  return { rows: list.slice(0, n), hidden: Math.max(0, list.length - n) };
}
