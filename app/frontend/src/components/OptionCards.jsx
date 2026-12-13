import { useRef } from 'react';
import { Check } from 'lucide-react';

// REQ-608 B5: a choice of 2-6 options shown as icon cards, never a select, menu or segmented switch.
// options: [{ id, label, detail?, icon (a lucide component), disabled? }]; value: the picked id; onChange(id).
// label names the group for assistive tech; columns (default: one per option, max 3) sets the grid; name/rest go on the group.
// Radio semantics: one tab stop (the picked card, or the first), arrow keys move and pick, Space/Enter pick. Cards are 56px+ tall.
export default function OptionCards({ options, value, onChange, label, columns, className = '', ...rest }) {
  const refs = useRef([]);
  const list = options || [];
  const cols = columns || Math.min(list.length, 3) || 1;
  const enabled = list.map((o, i) => (o.disabled ? -1 : i)).filter((i) => i >= 0);
  const tabbable = list.findIndex((o) => o.id === value && !o.disabled);
  const stop = tabbable >= 0 ? tabbable : enabled[0];
  const move = (from, step) => {
    const at = enabled.indexOf(from);
    const next = enabled[(at + step + enabled.length) % enabled.length];
    refs.current[next]?.focus();
    onChange?.(list[next].id);
  };
  const onKey = (e, i) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); move(i, 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); move(i, -1); }
  };
  return (
    <div role="radiogroup" aria-label={label} data-option-cards="" className={`grid gap-3 ${className}`}
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }} {...rest}>
      {list.map((o, i) => {
        const on = o.id === value;
        const Icon = o.icon;
        return (
          <button data-variant="secondary" key={o.id} ref={(el) => { refs.current[i] = el; }} type="button" role="radio" aria-checked={on} disabled={o.disabled}
            data-option-card={o.id} tabIndex={i === stop ? 0 : -1} onClick={() => onChange?.(o.id)} onKeyDown={(e) => onKey(e, i)}
            className={`relative flex min-h-14 min-w-6 flex-col items-start gap-1 rounded-lg border p-4 text-start transition-smooth glow-focus disabled:opacity-50 ${on ? 'border-db-red bg-surface ring-1 ring-db-red/40' : 'border-border bg-surface hover:border-border-strong'}`}>
            {Icon && <Icon size={20} aria-hidden className="text-db-red-fg" />}
            <span dir="auto" className="block text-sm font-bold text-text-primary">{o.label}</span>
            {o.detail && <span className="block text-xs text-text-secondary">{o.detail}</span>}
            {on && <Check size={16} aria-hidden data-option-check="" className="absolute end-3 top-3 text-db-red-fg" />}
          </button>
        );
      })}
    </div>
  );
}
