// REQ-587 W3: the scope. The whole Unity Catalog is the default, with live counts from GET /api/inspire/scope/counts. The second card lists the
// catalogs to untick. Writes draft.scopeCatalogs: null = the whole Unity Catalog, else the names left in. The business name is the shell's
// form part on the start step. Two icon cards pick the mode; the catalog list opens under "Choose catalogs" (docs#11). Props: draft, setDraft, settings, apiFetch, onReady; `embedded` = inside the Data step (REQ-606).
import { useEffect, useState } from 'react';
import { ListChecks } from 'lucide-react';
import { PRODUCTION_CATALOG_ADVICE, SCOPE_NOTE, scopeCountsText, scopePicksOnChoose } from '../../lib/startWizard';
import BusyNote from '../BusyNote';
import UcIcon from '../UcIcon';
import OptionCards from '../OptionCards';
import DevWarnings from './DevWarnings';
import { PlainMessage } from '../TechnicalDetails';

const COUNTS = new WeakMap();
export function scopeCounts(apiFetch, warehouseId, attempt = 0) { // the one count read, shared with the wizard's table count
  const mine = COUNTS.get(apiFetch) || COUNTS.set(apiFetch, new Map()).get(apiFetch);
  const key = `${warehouseId}|${attempt}`;
  if (!mine.has(key)) mine.set(key, apiFetch(`/api/inspire/scope/counts?warehouse_id=${encodeURIComponent(warehouseId)}`).catch((e) => { mine.delete(key); throw e; }));
  return mine.get(key);
}
export default function ScopeStep({ draft, setDraft, settings, apiFetch, onReady, embedded = false }) {
  const [catalogs, setCatalogs] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(false);
  const warehouseId = settings?.warehouseId || '';
  const included = Array.isArray(draft.scopeCatalogs) ? draft.scopeCatalogs : null;
  const some = open || !!included;

  useEffect(() => {
    let cancelled = false;
    // REQ-644: one count read per wizard (per apiFetch), kept across Back and Next.
    scopeCounts(apiFetch, warehouseId, attempt)
      .then((data) => { if (!cancelled) setCatalogs(data.catalogs || []); })
      .catch((err) => { if (!cancelled) { setCatalogs([]); setError(err.message || 'The counts could not be read.'); } });
    return () => { cancelled = true; };
  }, [apiFetch, warehouseId, attempt]);

  // Unticking everything leaves nothing to classify; a failed count read never blocks the whole-catalog default.
  useEffect(() => { onReady?.(!(included && included.length === 0)); }, [onReady, included]);

  const names = (catalogs || []).map((c) => c.name);
  const toggle = (name) => {
    const now = included || names;
    const next = now.includes(name) ? now.filter((n) => n !== name) : names.filter((n) => n === name || now.includes(n));
    setDraft({ scopeCatalogs: next.length === names.length ? null : next });
  };

  return (
    <section data-wiz-step={embedded ? undefined : 'scope'} className="space-y-4">
      <OptionCards label="Catalog scope" value={some ? 'some' : 'whole'} columns={2}
        onChange={(id) => { if (id === 'whole') { setOpen(false); setDraft({ scopeCatalogs: null }); } else { setOpen(true); setDraft({ scopeCatalogs: scopePicksOnChoose(included) }); } }}
        options={[{ id: 'whole', label: 'The whole Unity Catalog', icon: (p) => <UcIcon kind="catalog" {...p} /> }, { id: 'some', label: 'Choose catalogs', icon: ListChecks }]} />
      <div className="rounded-lg border border-border p-4">
        {catalogs === null && <BusyNote text="Counting your catalogs" className="text-sm text-text-secondary" />}
        {catalogs && !error && <p data-wiz-scope-counts="" className="text-sm text-text-secondary">{scopeCountsText(catalogs, included)}</p>}
        {error && (
          <div role="alert" className="text-sm text-error-fg">
            <PlainMessage as="span" text={error} />{' '}
            <button data-variant="secondary" type="button" className="underline" onClick={() => { setCatalogs(null); setError(''); setAttempt((n) => n + 1); }}>Try again</button>
          </div>
        )}
        <p className="mt-1 text-xs text-text-secondary">{SCOPE_NOTE}</p>
      </div>
      <p data-production-advice="" className="text-sm text-text-secondary">{PRODUCTION_CATALOG_ADVICE}</p>
      {some && (
        <div data-wiz-scope-advanced="" className="rounded-lg border border-border px-4 py-3">
          <div className="mt-3 flex gap-3 text-sm">
            <button data-variant="secondary" type="button" className="inline-flex min-h-6 items-center underline" onClick={() => setDraft({ scopeCatalogs: [] })}>Clear all</button>
            <button data-variant="secondary" type="button" className="inline-flex min-h-6 items-center underline" onClick={() => setDraft({ scopeCatalogs: null })}>Select all</button>
          </div>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {(catalogs || []).map((c) => (
              <li key={c.name}>
                <label data-wiz-scope-catalog={c.name} className="flex cursor-pointer items-center gap-3 rounded-lg border border-border px-3 py-2 text-sm">
                  <input type="checkbox" checked={!included || included.includes(c.name)} onChange={() => toggle(c.name)} />
                  <span className="min-w-0 truncate" title={c.name}>{c.name}</span>
                </label>
              </li>
            ))}
          </ul>
          <DevWarnings picks={(included || names).map((name) => ({ kind: 'catalog', name }))} />
        </div>
      )}
    </section>
  );
}
