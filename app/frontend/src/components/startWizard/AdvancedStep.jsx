// REQ-587 W8: today's launch options under a collapsed Advanced. Goals (instructions, priorities, domains) and Settings are the shell's form
// parts, drawn into the slot one at a time; the tab is draft.advancedTab. Nothing is added or dropped against the earlier flow.
import { useState } from 'react';
import { ListChecks, SlidersHorizontal } from 'lucide-react';
import { DATA_CHOOSE } from '../../lib/startWizard';
import { plural } from '../../lib/plural';
import { USE_CASE_LABEL_KEY, tableScopeSummary } from '../../lib/tableScope';

const TABS = [['goals', 'Goals', ListChecks], ['settings', 'Settings', SlidersHorizontal]];

// REQ-606: what the person chose, one card per earlier step, each with Edit.
function cardsOf(draft, scope = {}) {
  const rows = Object.keys(scope).filter((t) => t !== USE_CASE_LABEL_KEY).map((t) => `${t}: ${tableScopeSummary(scope[t])}`);
  const picks = draft.dataChoice === DATA_CHOOSE && Array.isArray(draft.chosen) ? draft.chosen : null;
  const cats = picks ? new Set(picks.map((x) => x.split('.')[0])).size : Array.isArray(draft.scopeCatalogs) ? draft.scopeCatalogs.length : 0;
  const all = Array.isArray(draft.joins) ? draft.joins : [];
  const kept = all.filter((j) => !j.removed); // T-JOIN-03: kept = suggested kept + added; removed ones are only counted
  const gone = all.length - kept.length;
  return [
    ['Business', 'start', draft.businessName],
    ['Data', 'data', picks || cats ? `${plural(cats, 'catalog')}${picks ? `, ${picks.length} picked` : ''}` : 'The whole Unity Catalog'],
    ['Classify and links', 'tree', `${plural(Array.isArray(draft.tables) ? draft.tables.length : 0, 'table')}, ${plural(kept.length, 'link')}${gone ? ` (${gone} removed)` : ''}`],
    ['Domains', 'domains', plural(Array.isArray(draft.domains) ? draft.domains.length : 0, 'domain')],
    ['Row filters', 'filters', rows.join('; ') || 'None'],
    ['Use-case label', 'filters', scope[USE_CASE_LABEL_KEY] || 'None'],
  ];
}

export default function AdvancedStep({ draft, setDraft, setSlot, onEditStep, summary, children }) {
  const [open, setOpen] = useState(false);
  const tab = draft.advancedTab || 'goals';
  return (
    <section data-wiz-step="review" className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {cardsOf(draft, summary?.tableScope || undefined).map(([label, id, value]) => (
          <div key={label} className="flex items-start gap-3 rounded-lg border border-border px-4 py-3">
            <div className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-text-secondary">{label}</span>
              <span className="block break-words text-sm text-text-primary">{value}</span>
            </div>
            <button data-variant="secondary" type="button" aria-label={`Edit ${label}`} onClick={() => onEditStep?.(id)} className="inline-flex min-h-6 min-w-6 shrink-0 items-center justify-center text-sm font-semibold text-primary-fg hover:underline">Edit</button>
          </div>
        ))}
      </div>
      {children}
      <p className="text-sm text-text-secondary">go/inspire runs the plan you built. The options below are the same ones as before; leave them closed to use the defaults.</p>
      <details data-wiz-advanced="" open={open} className="rounded-lg border border-border px-4 py-2">
        <summary onClick={(e) => { e.preventDefault(); setOpen((v) => !v); }} className="flex min-h-6 cursor-pointer items-center text-sm font-semibold text-text-primary">More settings (optional)</summary>
        <div className="mt-3 space-y-4">
          <div className="flex gap-2">
            {TABS.map(([id, label, Icon]) => (
              <button data-variant="secondary" key={id} type="button" aria-pressed={tab === id} onClick={() => setDraft({ advancedTab: id })}
                className={`inline-flex min-h-8 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm ${tab === id ? 'border-db-red/40 bg-db-red-50 font-semibold' : 'border-border bg-surface'}`}><Icon size={14} aria-hidden />{label}</button>
            ))}
          </div>
          <div ref={setSlot} />
        </div>
      </details>
    </section>
  );
}
