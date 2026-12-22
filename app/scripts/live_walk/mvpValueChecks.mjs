// REQ-484: pure verdicts for the built MVP's value chip. `text` is the chip label, `title` its tooltip (the per-case pricing line).
const NOT_SET = /Value not set/i;
const PER_CASE = /Based on \w+ value of .*?so (\S*\d\S*) per .+? resolved/i;
const COUNTER = /^\+?\S*\d\S*( so far)?$|so far|\+\S*\d/i;
export function verdictValue({ text = '', title = '' }) {
  const t = text.trim();
  if (!t || NOT_SET.test(t)) return { perCase: { rag: 'FAIL', cause: `chip reads "${t || 'nothing'}": the MVP did not take the saved value` }, counter: { rag: 'FAIL', cause: `chip reads "${t || 'nothing'}": no counter` } };
  const m = PER_CASE.exec(title.replace(/\s+/g, ' '));
  return {
    perCase: m ? { rag: 'PASS', cause: `one case priced at ${m[1]}` } : { rag: 'FAIL', cause: `tooltip does not price a case: "${title.slice(0, 120)}"` },
    counter: COUNTER.test(t) ? { rag: 'PASS', cause: `counter reads "${t}"` } : { rag: 'FAIL', cause: `chip "${t}" is not a counter` },
  };
}

export function verdictValueSql({ title = '' }, valueSql) {
  if (valueSql === undefined || valueSql === true || String(valueSql).trim() === '') return { rag: 'BLOCKED', cause: 'R04 needs --value-sql: the saved value read by SQL' };
  const want = Number(String(valueSql).replace(/[^\d.-]/g, ''));
  const m = PER_CASE.exec(title.replace(/\s+/g, ' '));
  if (!m) return { rag: 'FAIL', cause: `tooltip does not price a case: "${title.slice(0, 120)}"` };
  const got = Number(m[1].replace(/[^\d.-]/g, ''));
  return got === want ? { rag: 'PASS', cause: `chip prices ${got}, SQL says ${want}` } : { rag: 'FAIL', cause: `chip prices ${got}, SQL says ${want}` };
}
