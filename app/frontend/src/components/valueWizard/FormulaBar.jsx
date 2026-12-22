import { useRef } from 'react';
import { formulaBoxesOf, defaultSteps } from '../../lib/formulaBoxes.js';

export { formulaBoxesOf, defaultSteps };

export default function FormulaBar({ plan, answers, yearly, status, steps, current, onEdit }) {
  const boxes = formulaBoxesOf({ plan, answers, yearly, status, steps, current });
  const seen = useRef({});
  const last = useRef('');
  for (const b of boxes) { if (seen.current[b.id] !== undefined && seen.current[b.id] !== b.text) last.current = b.id; seen.current[b.id] = b.text; }
  return (
    // c34_fit: one row on every step (no wrap), so the wizard body keeps its height; a long line is cut with its full text in the title.
    <div data-value-formula-bar="" className="flex items-stretch gap-1 text-sm leading-4 tabular-nums">
      {boxes.map((b) => (
        <div key={b.id} data-formula-box={b.id} data-term-source={b.source} data-reached={String(b.reached)} title={`${b.label}: ${b.text}, ${b.sub}`} className={`flex min-w-0 flex-1 flex-col rounded border border-border px-1.5 py-0.5 transition-colors duration-300 ${last.current === b.id ? 'bg-warning-bg' : ''}`}>
          <span className="truncate text-text-secondary">{b.label}</span>
          <b className="truncate text-sm text-text-primary">{b.text}</b>
          <span className="flex gap-1 text-text-secondary"><span className="truncate">{b.sub}</span>
            {b.reached && <button data-variant="secondary" type="button" data-formula-edit={b.id} data-edit-step={b.step} aria-label={`Edit ${b.label}`} onClick={() => onEdit?.({ step: b.step, ...(b.focus ? { focus: b.focus } : {}) })} className="ms-auto shrink-0 text-primary underline">Edit</button>}</span>
        </div>
      ))}
    </div>
  );
}
