// REQ-587 W2: find or choose. Let Inspire find suitable data (the guided steps) or Let me choose (the earlier Business, Data, Goals flow).
import { MousePointerClick, Sparkles } from 'lucide-react';
import { DATA_CHOOSE, DATA_FIND, KIND_HINT, KIND_TEXT } from '../../lib/startWizard';

const ICON = { [DATA_FIND]: Sparkles, [DATA_CHOOSE]: MousePointerClick };

// REQ-608 proposal#4/#25: the two icon cards (label and hint) of the Data step.
export function KindChoice({ draft, setDraft }) {
  return (
    <div role="group" aria-label="Which data should go/inspire use?" className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {[DATA_FIND, DATA_CHOOSE].map((id) => { const Icon = ICON[id]; return (
        <button data-variant="secondary" key={id} type="button" data-wiz-kind={id} aria-pressed={draft.dataChoice === id} onClick={() => setDraft(id === draft.dataChoice ? {} : { dataChoice: id, treeResult: null, tree: null, tables: null, domains: null })}
          className={`rounded-lg border text-start transition-smooth glow-focus p-3 ${draft.dataChoice === id ? 'border-db-red bg-surface ring-1 ring-db-red/40' : 'border-border bg-surface hover:border-border-strong'}`}>
          <span className="flex items-center gap-2">
            <Icon size={20} aria-hidden data-wiz-kind-icon="" className="shrink-0 text-db-red-fg" />
            <span className="block text-sm font-semibold text-text-primary">{KIND_TEXT[id]}</span>
          </span>
          <span className="mt-1 block text-xs text-text-secondary">{KIND_HINT[id]}</span>
        </button>
      ); })}
    </div>
  );
}

export default function DiscoverKindStep({ draft, setDraft }) {
  return (
    <section data-wiz-step="kind" className="space-y-4">
      <KindChoice draft={draft} setDraft={setDraft} />
    </section>
  );
}
