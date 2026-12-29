import { useState } from 'react';
import { Hand, Rows3, Sparkles } from 'lucide-react';
import OptionCards from './OptionCards';
import DataFilters from './DataFilters';
import DescribeFocus from './DescribeFocus';
import RelationshipsSection from './RelationshipsSection';
import useDataTables from './useDataTables';

// The one line for the metric views left out (REQ-370): the count, why, and the names behind a "Show them" control.
function MetricViewsLine({ names }) {
  const [open, setOpen] = useState(false);
  const many = names.length !== 1;
  return (
    <div data-metric-views-left-out role="status" className="text-warning-fg space-y-1">
      <p>
        {names.length} metric view{many ? 's are' : ' is'} left out of Data Management: {many ? 'they' : 'it'} cannot be filtered.{' '}
        <button data-variant="secondary" type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="underline">Show {many ? 'them' : 'it'}</button>
      </p>
      {open && (
        <ul data-metric-views-names className="font-mono text-text-secondary ps-4 list-disc">
          {names.map((name) => <li key={name}>{name}</li>)}
        </ul>
      )}
    </div>
  );
}

const FOCUS_OPTIONS = [
  { id: 'all', label: 'Use all rows', detail: 'Read every row of every table you picked.', icon: Rows3 },
  { id: 'describe', label: 'Describe what to keep', detail: 'Say it in words; go/inspire proposes the filters.', icon: Sparkles },
  { id: 'hand', label: 'Set filters by hand', detail: 'Search a column and filter its values.', icon: Hand },
];

// Data Management (REQ-361): two sections in order. Relationships first (how the picked tables join), then the Data filter.
export default function DataManagement({ scope, scopes, relationships, onRelationships, apiFetch, warehouseId, mode, onMode, picked, onLeaveOut, hideRelationships, ...rest }) {
  const listing = useDataTables({ scope, scopes, apiFetch, warehouseId });
  const [focus, setFocus] = useState({ text: '', status: 'idle', found: { filters: [], tables: [] } }); // Describe state, kept while the card is switched
  return (
    <div data-data-management role="region" aria-labelledby="data-management-title" className="space-y-6 text-xs">
      <h2 id="data-management-title" className="text-sm font-bold text-text-primary">Data Management</h2>
      {listing.metricViews.length > 0 && <MetricViewsLine names={listing.metricViews} />}
      {!hideRelationships && <section aria-labelledby="data-management-relationships" data-section="relationships" className="space-y-2">
        <h3 id="data-management-relationships" className="text-sm font-bold text-text-primary">Relationships</h3>
        <p className="text-text-secondary">How the tables you picked join. go/inspire suggests them from declared keys, then from matching column names.</p>
        <RelationshipsSection tables={listing.tables} relationships={relationships} onRelationships={onRelationships} apiFetch={apiFetch}
          warehouseId={warehouseId} onMetricViews={listing.addMetricViews} />
      </section>}
      <section aria-labelledby="data-management-filter" data-section="data-filter" className="space-y-2">
        <h3 id="data-management-filter" className="text-sm font-bold text-text-primary">Data filter</h3>
        <OptionCards label="How go/inspire keeps rows" options={FOCUS_OPTIONS} value={mode} onChange={onMode} />
        {mode === 'describe' && <DescribeFocus tables={listing.tables} onScopes={rest.onScopes} apiFetch={apiFetch} warehouseId={warehouseId} onMode={onMode} picked={picked} onLeaveOut={onLeaveOut} focus={focus} setFocus={setFocus} />}
        {mode === 'hand' && <DataFilters scope={scope} scopes={scopes} tables={listing.tables} listing={listing} apiFetch={apiFetch} warehouseId={warehouseId}
          onMetricViews={listing.addMetricViews} {...rest} />}
      </section>
    </div>
  );
}
