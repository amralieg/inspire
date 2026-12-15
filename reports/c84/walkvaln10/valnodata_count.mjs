// Record count for the C72-VALUE-NODATA walk, read from the Data step of the value wizard.
// The scope box ([data-scope-facts], e.g. "7,500,000 open orders, 1 Jan 1992 to 2 Aug 1998") is the source of truth.
// The header chip "Records counted N" only fills in after a scope is chosen, so a chip of 0 at step 1 is unknown (null), not empty.
const num = (s) => Number(String(s).replace(/,/g, ''));

export function scopeCount(scopeText) {
  const m = /(\d[\d,]*)\s+[A-Za-z][^,\d]*,/.exec(String(scopeText || '').replace(/\s+/g, ' '));
  return m ? num(m[1]) : null;
}

export function recordsCounted(dialogText, scopeText) {
  const fromScope = scopeCount(scopeText);
  if (fromScope !== null) return fromScope;
  const chip = /Records counted\s*([\d,]+)/.exec(String(dialogText || '').replace(/\s+/g, ' '));
  const n = chip ? num(chip[1]) : null;
  return n ? n : null;
}

// The walkvaln9 logic, kept only so the local check can show the old false EMPTY.
export function recordsCountedOld(dialogText, scopeText) {
  const m = /Records counted\s*([\d,]+)/.exec(dialogText) || /^.*?(\d[\d,]*) [^,]*?,/.exec(scopeText || '');
  return m ? num(m[1]) : null;
}
