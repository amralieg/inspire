// REQ-053: judge the header row read from an answer table. Must fail when no header is found.
const UP = /\b[A-Z]{2,}(?:_[A-Z0-9]+)+\b|\b[A-Z]{3,}(?: [A-Z]{3,}){1,}\b/; // SQL-alias-like header: SUM_VALUE or SUM INCREMENTAL VALUE
export function judgeHeads(heads) {
  if (!heads.length) return ['no table header seen in any answer'];
  return heads.filter((h) => UP.test(h) || /_/.test(h)).map((h) => `header "${h}" is an SQL alias`);
}
