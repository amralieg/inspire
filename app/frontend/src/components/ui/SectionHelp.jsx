import { useId, useState } from 'react';
import { CircleHelp } from 'lucide-react';

export default function SectionHelp({ title, text }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <span data-section-help="" className="relative inline-flex">
      <button type="button" data-variant="secondary" aria-label={`Help: ${title}`} aria-expanded={open} aria-controls={id} onClick={() => setOpen((v) => !v)}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-text-secondary hover:bg-bg-subtle hover:text-text-primary glow-focus">
        <CircleHelp size={16} aria-hidden="true" />
      </button>
      {open && <span id={id} role="note" className="absolute start-0 top-7 z-10 w-64 rounded-md border border-border bg-surface p-2 text-sm text-text-primary shadow-sm">{text}</span>}
    </span>
  );
}
