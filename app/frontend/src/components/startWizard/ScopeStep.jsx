// REQ-587 W3: the scope. The whole Unity Catalog is the default, with live counts from GET /api/inspire/scope/counts. Advanced (closed) lists the
// catalogs to untick. Writes draft.scopeCatalogs: null = the whole Unity Catalog, else the names left in. The business name is the shell's
// form part, drawn into the slot. Props: draft, setDraft, settings, apiFetch, onReady, setSlot.
import { useEffect, useState } from 'react';
import { PRODUCTION_CATALOG_ADVICE, SCOPE_NOTE, scopeCountsText } from '../../lib/startWizard';
import BusyNote from '../BusyNote';
import DevWarnings from './DevWarnings';
import { PlainMessage } from '../TechnicalDetails';

export default function ScopeStep({ draft, setDraft, settings, apiFetch, onReady, setSlot }) {
  const [catalogs, setCatalogs] = useState(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(false);
  const warehouseId = settings?.warehouseId || '';
  const included = Array.isArray(draft.scopeCatalogs) ? draft.scopeCatalogs : null;

  useEffect(() => {
    let cancelled = false;
    apiFetch(`/api/inspire/scope/counts?warehouse_id=${encodeURIComponent(warehouseId)}`)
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
    <section data-wiz-step="scope" className="space-y-4">
      <h3 className="text-base font-bold text-text-primary">What should Inspire look at?</h3>
      <div className="rounded-lg border border-border p-4">
        <p className="text-sm font-semibold text-text-primary">{included ? 'Selected catalogs' : 'The whole Unity Catalog'}</p>
        {catalogs === null && <BusyNote text="Counting your catalogs" className="mt-1 text-sm text-text-secondary" />}
        {catalogs && !error && <p data-wiz-scope-counts="" className="mt-1 text-sm text-text-secondary">{scopeCountsText(catalogs, included)}</p>}
        {error && (
          <div role="alert" className="mt-1 text-sm text-error-fg">
            <PlainMessage as="span" text={error} />{' '}
            <button type="button" className="underline" onClick={() => { setCatalogs(null); setError(''); setAttempt((n) => n + 1); }}>Try again</button>
          </div>
        )}
        <p className="mt-1 text-xs text-text-secondary">{SCOPE_NOTE}</p>
      </div>
      <details data-wiz-scope-advanced="" open={open} className="rounded-lg border border-border px-4 py-2">
        <summary onClick={(e) => { e.preventDefault(); setOpen((v) => !v); }} className="cursor-pointer text-sm font-semibold text-text-primary">Advanced: choose catalogs</summary>
        {open && <p data-production-advice="" className="mt-3 text-sm text-text-secondary">{PRODUCTION_CATALOG_ADVICE}</p>}
        {open && <DevWarnings picks={(included || names).map((name) => ({ kind: 'catalog', name }))} />}
        {open && (
          <div className="mt-3 flex gap-3 text-sm">
            <button type="button" className="underline" onClick={() => setDraft({ scopeCatalogs: [] })}>Clear all</button>
            <button type="button" className="underline" onClick={() => setDraft({ scopeCatalogs: null })}>Select all</button>
          </div>
        )}
        {open && (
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
        )}
      </details>
      <div ref={setSlot} />
    </section>
  );
}
