import { useId, useState } from 'react';
import { CircleHelp } from 'lucide-react';

export default function HelpTip({ text }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  if (!text) return null;
  return (
    <span className="relative inline-flex shrink-0 align-middle">
      <button type="button" data-help-tip="" aria-label={text} title={text} aria-expanded={open} aria-controls={id}
        onClick={() => setOpen(true)} onFocus={() => setOpen(true)} onBlur={() => setOpen(false)} onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); } }}
        className="inline-flex text-text-secondary hover:text-text-primary focus-visible:text-text-primary">
        <CircleHelp size={14} aria-hidden="true" />
      </button>
      {open && (
        <span id={id} data-help-tip-text="" aria-hidden="true" dir="auto"
          className="absolute start-0 top-full z-30 mt-1 w-64 max-w-[80vw] rounded-md border border-border bg-bg px-2 py-1 text-xs font-normal leading-snug text-text-primary shadow-lg">
          {text}
        </span>
      )}
    </span>
  );
}
