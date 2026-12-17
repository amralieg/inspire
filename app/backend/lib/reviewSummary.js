// REQ-806: the first Review page load reads a summary of the run. The long bodies (SQL, Technical Design, genie_instruction) stay out of it and load for one row when it is opened.
// A short head of SQL and genie_instruction stays, so the favorite key (first 120 characters of SQL) and the "has Databricks AI instructions" tests give the same answers as with the full text.
const SQL_HEAD = 120;
const GENIE_HEAD = 121;
const HEAVY_KEYS = ['SQL', 'sql', 'sql_query', 'Technical Design', 'high_level_design', 'genie_instruction', 'Genie_Instruction', 'GENIE_INSTRUCTION'];
const isSummary = (query) => String((query && query.view) || '') === 'summary';

function summarizeUseCase(uc) {
  if (!uc || typeof uc !== 'object' || Array.isArray(uc)) return uc;
  const out = { ...uc, _summary: true };
  const sql = uc.SQL || uc.sql || uc.sql_query || '';
  const genie = uc.genie_instruction || uc.Genie_Instruction || uc.GENIE_INSTRUCTION || '';
  for (const key of HEAVY_KEYS) delete out[key];
  if (sql) out.SQL = String(sql).slice(0, SQL_HEAD);
  if (genie) out.genie_instruction = String(genie).slice(0, GENIE_HEAD);
  return out;
}

function summarizeResults(results) {
  if (!results || typeof results !== 'object') return results;
  const out = { ...results };
  if (Array.isArray(results.domains)) out.domains = results.domains.map((d) => (d && Array.isArray(d.use_cases) ? { ...d, use_cases: d.use_cases.map(summarizeUseCase) } : d));
  if (Array.isArray(results.use_cases)) out.use_cases = results.use_cases.map(summarizeUseCase);
  return out;
}

// The SQL column list for the use case read: the long columns are left out, and a head of genie_instruction is read under its own name.
const SUMMARY_EXCEPT = 'high_level_design, genie_instruction';
const SUMMARY_EXTRA = `, SUBSTR(genie_instruction, 1, ${GENIE_HEAD}) AS genie_instruction`;

// The long bodies of one use case, from the stored run (SQL) and the use case row (design, instructions), under the names the cards read.
function detailOf(results, row, id) {
  const all = [];
  for (const d of (results && results.domains) || []) for (const uc of (d && d.use_cases) || []) all.push(uc);
  for (const uc of (results && results.use_cases) || []) all.push(uc);
  const hit = all.find((uc) => uc && String(uc.No ?? uc.id ?? '') === String(id)) || {};
  const r = row || {};
  return {
    id: String(id),
    SQL: String(hit.SQL || hit.sql || hit.sql_query || ''),
    'Technical Design': String(r.high_level_design || hit['Technical Design'] || hit.high_level_design || ''),
    genie_instruction: String(r.genie_instruction || hit.genie_instruction || hit.Genie_Instruction || ''),
  };
}

module.exports = { isSummary, summarizeUseCase, summarizeResults, detailOf, SUMMARY_EXCEPT, SUMMARY_EXTRA, SQL_HEAD, GENIE_HEAD };
