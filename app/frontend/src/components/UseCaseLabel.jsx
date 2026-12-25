import { useState } from 'react';
import { ChevronDown, Tag } from 'lucide-react';
import { groupLabelOf } from '../lib/implementWizard';
import { filterValuesOf, labelAvailable, NO_FILTER_LABEL_TEXT } from '../lib/tableScope';

// REQ-612 G9' / REQ-613: "Name the use cases for" is its own Advanced row, independent of any filter, manual or automatic.
// label.text is what the person typed (null = not touched yet, so the label follows the picked "is" and "is one of" filter values).
// An empty label names nothing; with no filter every use case is renamed, with filters only the filtered ones (the notebook decides).
export const useCaseLabelOf = (label, scopes, tables) => !labelAvailable(scopes, tables) ? '' : (label.text ?? groupLabelOf(filterValuesOf(scopes, tables))).trim();

const BUTTON = 'inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap px-3 rounded-lg text-xs font-semibold border border-border bg-surface text-text-primary hover:bg-bg-subtle';
const FIELD = 'h-8 rounded-md border border-border bg-surface px-2 text-xs text-text-primary';

export default function UseCaseLabel({ scopes, tables, label, onLabel }) {
  const [open, setOpen] = useState(false);
  const prefill = groupLabelOf(filterValuesOf(scopes, tables));
  const shown = label.text ?? prefill;
  const name = useCaseLabelOf(label, scopes, tables);
  const available = labelAvailable(scopes, tables);
  return (
    <div className="border border-border rounded-xl overflow-hidden" data-testid="launch-use-case-label">
      <button data-variant="secondary" type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className="w-full flex items-start gap-2 px-4 py-3 text-start hover:bg-bg-subtle/50 transition-smooth">
        <Tag size={14} className="text-text-tertiary mt-0.5 shrink-0" />
        <span className="min-w-0">
          <span className="block text-xs font-bold text-text-primary">Name the use cases for</span>
          <span className="block text-xs text-text-tertiary">A name go/inspire works into each use case title, for example &quot;Improve Contoso customer experience&quot;.</span>
        </span>
        <span data-label-summary className="ms-auto text-xs text-text-secondary" dir="auto">{name || 'Off'}</span>
        <ChevronDown size={14} className={`text-text-tertiary transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="px-4 pb-4 pt-3 border-t border-border space-y-2 text-xs">
          <input dir="auto" type="text" aria-label="Use case label" data-use-case-label-text value={available ? shown : ''} disabled={!available} placeholder="Leave empty to name no use case"
            onChange={(e) => onLabel({ text: e.target.value })} className={`${FIELD} w-full`} />
          {label.text != null && prefill !== label.text && (
            <button data-variant="secondary" type="button" className={BUTTON} onClick={() => onLabel({ text: null })}>Use the filter values</button>
          )}
          {!available && <p data-label-unavailable className="text-text-tertiary">{NO_FILTER_LABEL_TEXT}</p>}
          <p className="text-text-tertiary">
            With no filter set, every use case gets this name. With filters set, only the use cases that read a filtered table do.
            It is filled in from the values of your filters, and you can change or clear it.
          </p>
        </div>
      )}
    </div>
  );
}
