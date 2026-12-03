import { useRef } from 'react';
import { totalFormulaOf } from '../../lib/valueModel.js';

// REQ-594a: the whole total as one line of terms in the dialog footer, on every step. The term whose value changed last pulses (CSS transition).
export default function FormulaFooter({ plan, answers, yearly, status }) {
  const { text, terms } = totalFormulaOf({ plan, answers, yearly: status === 'error' ? null : yearly });
  const seen = useRef({});
  const last = useRef('');
  for (const t of terms) { if (seen.current[t.id] !== undefined && seen.current[t.id] !== t.value) last.current = t.id; seen.current[t.id] = t.value; }
  const end = text.slice(text.lastIndexOf('= ') + 2);
  return (
    <p data-value-formula-footer="" title={text} className="flex min-w-0 basis-full text-sm tabular-nums text-text-primary">
      {plan && <span className="min-w-0 truncate">{terms.map((t, i) => (
        <span key={t.id}>
          {i > 0 && <span aria-hidden="true">{i === terms.length - 1 ? ' × ' : ' + '}</span>}
          <span data-formula-term={t.id} data-term-source={t.source} className={`rounded px-0.5 transition-colors duration-300 ${last.current === t.id ? 'bg-warning-bg' : ''}`}>{t.text || t.label}</span>
        </span>
      ))}</span>}
      <span className="shrink-0 whitespace-pre"> = <b data-formula-total="">{end}</b></span>
    </p>
  );
}
