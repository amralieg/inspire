// Pure check over what the page shows (a node test can drive it): the answer region's text, header texts, row cell counts, table count.
// innerText puts a tab between table cells; only tabs outside the answer tables are a raw dump.
export function textOutsideTables(full, tableTexts) { return tableTexts.reduce((t, x) => (x ? t.replace(x, '') : t), full); }

export function checkAnswer({ text, headers, rowCells, tables }) {
  const failures = [];
  if (tables !== 1) failures.push(`expected one answer table, found ${tables}`);
  if (!headers.length) failures.push('answer table has no headers');
  if (rowCells.some((n) => n !== headers.length)) failures.push(`a row has ${rowCells.join('/')} cells for ${headers.length} headers`);
  if (/Asked Genie:/.test(text)) failures.push('answer text starts with internal wording "Asked Genie:"');
  if (/\t/.test(text)) failures.push('answer holds a tab-separated dump');
  return failures;
}

