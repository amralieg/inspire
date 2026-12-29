import { factorsOf } from '../../lib/valueFormula.js';

// REQ-492: the formula as boxes: one per input, joined by signs into the result box. The numbers are the same ones the sentence under it shows; the result is the server's amount.
export function diagramParts(driver, inputs, part, currency) {
  const { parts, boxes, longer } = factorsOf(driver, inputs, part, currency);
  return longer || !parts.length || parts.includes(null) ? null : { parts, boxes };
}

export default function FormulaDiagram({ parts: given, boxes: givenBoxes, amount, label, driver, inputs, part, currency }) {
  const { parts, boxes } = given ? { parts: given, boxes: givenBoxes } : diagramParts(driver, inputs, part, currency) || {};
  if (!parts) return null;
  label = label || `${parts.join(' × ')} = ${amount}`;
  return (
    <div data-formula-diagram="" data-formula-line="" role="img" aria-label={label} title={label} className="flex min-w-0 items-center gap-1.5">
      {parts.map((p, k) => (
        <span key={k} className="contents">
          {k > 0 && <span data-diagram-op="" className="text-base font-bold text-text-secondary">×</span>}
          <span data-diagram-input={k} title={p} className="min-w-0 line-clamp-1 break-words rounded-md border border-border bg-bg px-2 py-1 text-sm font-semibold tabular-nums text-text-primary">{boxes?.[k] ?? p}</span>
        </span>
      ))}
      <span data-diagram-op="" className="text-base font-bold text-text-secondary">=</span>
      <span data-diagram-result="" className="shrink-0 rounded-md border border-primary-solid bg-bg-subtle px-2.5 py-1 text-sm font-extrabold tabular-nums text-text-primary">{amount}</span>
    </div>
  );
}
