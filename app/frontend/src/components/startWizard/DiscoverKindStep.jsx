// REQ-587 W2: find or choose. Let Inspire find suitable data (the guided steps) or Let me choose (the earlier Business, Data, Goals flow).
import { MousePointerClick, Sparkles } from 'lucide-react';
import { DATA_CHOOSE, DATA_FIND, KIND_HINT, KIND_TEXT } from '../../lib/startWizard';

const ICON = { [DATA_FIND]: Sparkles, [DATA_CHOOSE]: MousePointerClick };

// REQ-606 I3: the two buttons. `compact` is the segmented control of the Data step (one line each, the hint as a tooltip); otherwise two cards.
export function KindChoice({ draft, setDraft, compact = false }) {
  return (
    <div role="group" aria-label="Which data should Inspire use?" className={compact ? 'inline-flex max-w-full flex-wrap gap-2' : 'grid grid-cols-1 gap-3 sm:grid-cols-2'}>
      {[DATA_FIND, DATA_CHOOSE].map((id) => { const Icon = ICON[id]; return (
        <button key={id} type="button" data-wiz-kind={id} aria-pressed={draft.dataChoice === id} title={compact ? KIND_HINT[id] : undefined} onClick={() => setDraft(id === draft.dataChoice ? {} : { dataChoice: id, treeResult: null, tree: null, tables: null, domains: null })}
          className={`rounded-lg border text-start transition-smooth glow-focus ${compact ? 'flex min-h-14 items-center gap-2 px-3 py-2' : 'p-4'} ${draft.dataChoice === id ? 'border-db-red bg-surface ring-1 ring-db-red/40' : 'border-border bg-surface hover:border-border-strong'}`}>
          <Icon size={20} aria-hidden data-wiz-kind-icon="" className={`text-db-red-fg${compact ? ' shrink-0' : ' mb-1'}`} />
          <span className={compact ? 'text-sm font-semibold text-text-primary' : 'block text-sm font-semibold text-text-primary'}>{KIND_TEXT[id]}</span>
          {!compact && <span className="mt-1 block text-xs text-text-secondary">{KIND_HINT[id]}</span>}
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
