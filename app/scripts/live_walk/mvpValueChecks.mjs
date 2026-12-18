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
