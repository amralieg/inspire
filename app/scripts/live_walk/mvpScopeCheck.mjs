export const scopeViewProblems = (name, definition, want = {}) => {
  const text = String(definition || '').replace(/\s+/g, ' ').trim();
  const m = /SELECT (.+?) FROM /i.exec(text);
  if (!m) return [`${name}: the view definition has no SELECT ... FROM`];
  const problems = [];
  const columns = m[1].split(',').map((c) => c.replace(/`/g, '').trim().toLowerCase());
  if (columns.some((c) => c === '*' || c.endsWith('.*'))) problems.push(`${name}: reads every column (SELECT *), not the selected columns`);
  const wantColumns = (want.columns || []).map((c) => c.toLowerCase());
  const missing = wantColumns.filter((c) => !columns.includes(c));
  const extra = wantColumns.length ? columns.filter((c) => !wantColumns.includes(c)) : [];
  if (missing.length) problems.push(`${name}: selected columns missing from the view: ${missing.join(', ')}`);
  if (extra.length) problems.push(`${name}: the view reads columns that were not selected: ${extra.join(', ')}`);
  const where = /\bWHERE (.+)$/i.exec(text.replace(/\)\s*$/, ''));
  for (const fragment of want.rows || []) {
    if (!where || !where[1].replace(/`/g, '').toLowerCase().includes(fragment.replace(/`/g, '').toLowerCase())) problems.push(`${name}: the view has no row filter containing "${fragment}"`);
  }
  return problems;
};
