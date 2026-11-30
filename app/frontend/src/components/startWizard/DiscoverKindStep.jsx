// REQ-587 W2: find or choose. Let Inspire find suitable data (the guided steps) or Let me choose (the earlier Business, Data, Goals flow).
import { MousePointerClick, Sparkles } from 'lucide-react';
import { DATA_CHOOSE, DATA_FIND, KIND_HINT, KIND_TEXT } from '../../lib/startWizard';

const ICON = { [DATA_FIND]: Sparkles, [DATA_CHOOSE]: MousePointerClick };

export default function DiscoverKindStep({ draft, setDraft }) {
  return (
    <section data-wiz-step="kind" className="space-y-4">
      <h3 className="text-base font-bold text-text-primary">Which data should Inspire use?</h3>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[DATA_FIND, DATA_CHOOSE].map((id) => { const Icon = ICON[id]; return (
          <button key={id} type="button" data-wiz-kind={id} aria-pressed={draft.dataChoice === id} onClick={() => setDraft({ dataChoice: id })}
            className={`rounded-lg border p-4 text-start transition-smooth glow-focus ${draft.dataChoice === id ? 'border-db-red/40 bg-db-red-50' : 'border-border bg-surface hover:border-border-strong'}`}>
            <Icon size={20} aria-hidden data-wiz-kind-icon="" className="mb-1 text-db-red-fg" />
            <span className="block text-sm font-semibold text-text-primary">{KIND_TEXT[id]}</span>
            <span className="mt-1 block text-xs text-text-secondary">{KIND_HINT[id]}</span>
          </button>
        ); })}
      </div>
    </section>
  );
}
