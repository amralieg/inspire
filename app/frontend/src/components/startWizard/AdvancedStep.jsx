// REQ-587 W8: today's launch options under a collapsed Advanced. Goals (instructions, priorities, domains) and Settings are the shell's form
// parts, drawn into the slot one at a time; the tab is draft.advancedTab. Nothing is added or dropped against the earlier flow.
import { useState } from 'react';

const TABS = [['goals', 'Goals'], ['settings', 'Settings']];

export default function AdvancedStep({ draft, setDraft, setSlot }) {
  const [open, setOpen] = useState(false);
  const tab = draft.advancedTab || 'goals';
  return (
    <section data-wiz-step="advanced" className="space-y-4">
      <h3 className="text-base font-bold text-text-primary">Ready to start</h3>
      <p className="text-sm text-text-secondary">Inspire runs the plan you built. The options below are the same ones as before; leave them closed to use the defaults.</p>
      <details data-wiz-advanced="" open={open} className="rounded-lg border border-border px-4 py-2">
        <summary onClick={(e) => { e.preventDefault(); setOpen((v) => !v); }} className="cursor-pointer text-sm font-semibold text-text-primary">Advanced settings</summary>
        <div className="mt-3 space-y-4">
          <div className="flex gap-2">
            {TABS.map(([id, label]) => (
              <button key={id} type="button" aria-pressed={tab === id} onClick={() => setDraft({ advancedTab: id })}
                className={`rounded-lg border px-3 py-1.5 text-sm ${tab === id ? 'border-db-red/40 bg-db-red-50 font-semibold' : 'border-border bg-surface'}`}>{label}</button>
            ))}
          </div>
          <div ref={setSlot} />
        </div>
      </details>
    </section>
  );
}
