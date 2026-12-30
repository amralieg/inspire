// REQ-577, REQ-578, REQ-587, REQ-593 W3/W6, REQ-606: the one Data step. Two icon cards (find or choose, draft.dataChoice) sits above either the scope body
// (find) or the Object | Access grid (choose) under one sticky selection bar: counts, a one-line warning with "Why?", and "View all".
// What the person ticks is draft.chosen (the highest fully-ticked catalog, catalog.schema or catalog.schema.table names); the launch reads it
// (LaunchPage takes it as wiz.chosen). The shell draws the heading and the business name; every prop after apiFetch is optional.
import { useCallback, useEffect, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { DATA_CHOOSE, DATA_FIND, PATH_MATCH, leaveOut, PRODUCTION_CATALOG_ADVICE, TABLE_SELECTION_WARN_THRESHOLD, usableChosen } from '../../lib/startWizard';
import { devWarningLines } from '../../lib/devNames';
import { plural, shown } from '../../lib/plural';
import { PlainMessage } from '../TechnicalDetails';
import RequestAccessBar from '../RequestAccessBar';
import CatalogGrid from './CatalogGrid';
import { KindChoice } from './DiscoverKindStep';
import ScopeStep from './ScopeStep';
import { sourceFilterCounts } from '../../lib/tableScope';


function SelectionBar({ chosen, count, checks }) {
  const [why, setWhy] = useState(false);
  const [all, setAll] = useState(false);
  const level = (n) => chosen.filter((x) => x.split('.').length === n).length;
  const counts = [level(1) && plural(level(1), 'catalog'), level(2) && plural(level(2), 'schema'), chosen.length > 0 && typeof count === 'number' && `${plural(count, 'table')} you can read`].filter(Boolean).join(' · ');
  const warning = [...devWarningLines(chosen.filter((n) => n.split('.').length < 3).map((name) => ({ kind: name.includes('.') ? 'schema' : 'catalog', name }))),
    typeof count === 'number' && count > TABLE_SELECTION_WARN_THRESHOLD && `${plural(count, 'table')} picked, so this run will likely take longer.`].filter(Boolean).join(' ');
  return (
    <>
      <div data-wiz-selection="" className="sticky -top-4 z-10 rounded-lg border border-border bg-surface px-3 py-2 text-sm">
        <div className="flex items-center gap-3">
          <span data-wiz-selection-counts="" className="font-semibold text-text-primary">{counts || (chosen.length ? '' : 'Nothing picked yet')}</span>
          {chosen.length > 0 && <button data-variant="secondary" type="button" aria-expanded={all} onClick={() => setAll((v) => !v)} className="glow-focus inline-flex min-h-6 items-center text-xs font-semibold text-primary-fg hover:underline">View all</button>}
        </div>
        {warning && (
          <div className="mt-1 flex items-center gap-2 text-xs text-warning-fg">
            <AlertCircle size={14} aria-hidden className="shrink-0" />
            <span data-wiz-selection-warning="" role="status" title={warning} className="min-w-0 truncate">{warning}</span>
            <button data-variant="secondary" type="button" aria-expanded={why} onClick={() => setWhy((v) => !v)} className="glow-focus inline-flex min-h-6 shrink-0 items-center font-semibold underline">Why?</button>
          </div>
        )}
        {(why || chosen.length === 0) && <p data-production-advice="" className="mt-1 text-xs text-text-secondary">{PRODUCTION_CATALOG_ADVICE}</p>}
        {all && <ul data-wiz-selection-all="" className="mt-2 max-h-40 space-y-0.5 overflow-auto text-xs text-text-primary">{chosen.map((n) => <li key={n} className="break-all">{n}</li>)}</ul>}
      </div>
      {checks.map((t) => <PlainMessage key={t} text={t} role="status" data-wiz-check="" className="whitespace-pre-line text-sm text-warning-fg" />)}
    </>
  );
}

// REQ-AUD-04: the run check's unreadable tables as one notice with Request access and Leave them out; the launch check stays the last guard.
export function AccessNote({ tables, count, onLeave }) {
  const bad = count - tables.length;
  return (
    <div data-data-access-note="" role="status" className="space-y-2 rounded-lg border border-border bg-surface p-3 text-sm text-warning-fg">
      <p>{typeof count === 'number' && bad >= 0 ? `You can read ${shown(bad)} of ${plural(count, 'table')}. ` : ''}{tables.length} need access: {tables.join(', ')}. Request Access first, or choose other tables you can read.</p>
      <RequestAccessBar objects={tables.map((t) => ({ type: 'table', full_name: t }))} onSent={() => {}} />
      <button data-variant="secondary" type="button" onClick={onLeave} className="glow-focus inline-flex min-h-6 items-center text-xs font-semibold underline">Leave them out</button>
    </div>
  );
}

function SourceFilters({ sources, scope, onEdit }) {
  const rows = sourceFilterCounts(sources, scope);
  if (!rows.length) return null;
  return (
    <div data-source-filters="" className="space-y-1 rounded-lg border border-border bg-surface p-3 text-sm">
      <p className="font-semibold text-text-primary">Filters</p>
      <ul className="space-y-1">
        {rows.map((r) => (
          <li key={r.source} data-source-filter={r.source} className="flex flex-wrap items-center gap-2 text-text-secondary">
            <span className="min-w-0 font-mono [overflow-wrap:anywhere]">{r.source}</span>
            <span>{plural(r.columnTables, 'table')} with column filters, {plural(r.rowFilters, 'row filter')}</span>
            <button data-variant="secondary" type="button" aria-label={`Edit filters for ${r.source}`} onClick={onEdit} className="glow-focus inline-flex min-h-6 items-center text-xs font-semibold underline">Edit filters</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function DataStep({ draft, setDraft, apiFetch, settings, onReady, catalogCache, count = null, checks = [], unreadable = [], locked = [], onLocked, onEditStep, tableScope }) {
  const left = Array.isArray(draft?.leftOut) ? draft.leftOut : [];
  const shown = unreadable.filter((t) => !left.includes(t));
  const chosen = Array.isArray(draft?.chosen) ? draft.chosen : [];
  const usable = usableChosen(chosen, locked);
  const loaded = useCallback((rows) => onLocked?.(rows.filter((r) => !r.accessible && !r.unknown).map((r) => r.fullName)), [onLocked]);
  const match = draft?.path === PATH_MATCH; // Match brings use cases for existing data: only the pick grid, no find choice
  const choice = match ? DATA_CHOOSE : draft?.dataChoice;
  const ready = choice === DATA_CHOOSE && usable.length > 0 && count !== 0 && shown.length === 0; // REQ-826: nothing starts with a table that cannot be read
  useEffect(() => { if (choice !== DATA_FIND) onReady?.(ready); }, [onReady, choice, ready]); // find: the scope body reports its own
  return (
    <section data-wiz-step="data" className="w-full space-y-4">
      {!match && <KindChoice draft={draft} setDraft={setDraft} />}
      {choice === DATA_FIND && apiFetch && <ScopeStep embedded draft={draft} setDraft={setDraft} settings={settings} apiFetch={apiFetch} onReady={onReady} />}
      {choice === DATA_CHOOSE && shown.length > 0 && <AccessNote tables={shown} count={count} onLeave={() => setDraft(leaveOut(draft, shown))} />}
      {choice === DATA_CHOOSE && <SelectionBar chosen={usable} count={count} checks={checks} />}
      {choice === DATA_CHOOSE && apiFetch && <CatalogGrid apiFetch={apiFetch} warehouseId={settings?.warehouseId || ''} deep cache={catalogCache} onLoaded={loaded} head="Object" picked={chosen} onChange={(next) => setDraft({ chosen: next })} />}
      {onEditStep && <SourceFilters sources={choice === DATA_CHOOSE ? usable : (Array.isArray(draft?.tables) ? draft.tables.map((t) => t.name) : [])} scope={tableScope} onEdit={() => onEditStep('filters')} />}
    </section>
  );
}
