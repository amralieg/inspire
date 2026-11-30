// c33 (REQ-577), REQ-593 W4/W5: Find suitable data for me. The catalogs as a Catalog | Access grid (catalog level only); "Find suitable for me" moves on to
// the classification step with the ticked accessible catalogs (none ticked = every accessible catalog).
// Props (lib/startWizard.js): draft, setDraft, settings, apiFetch, onReady, onEditStep.
import { useCallback, useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { NO_DATA_ROWS_NOTE, PRODUCTION_CATALOG_ADVICE } from '../../lib/startWizard';
import CatalogGrid from './CatalogGrid';
import DevWarnings from './DevWarnings';

export default function FindDataStep({ draft, setDraft, settings, apiFetch, onReady, onEditStep }) {
  const [accessible, setAccessible] = useState([]);
  const picked = Array.isArray(draft?.catalogs) ? draft.catalogs : [];
  const onLoaded = useCallback((rows) => setAccessible(rows.filter((r) => r.accessible).map((r) => r.fullName)), []);

  useEffect(() => { onReady?.(picked.length > 0); }, [onReady, picked.length]);

  const toggle = (name) => setDraft({ catalogs: picked.includes(name) ? picked.filter((n) => n !== name) : [...picked, name] });
  const go = () => { setDraft({ scopeCatalogs: picked.length ? picked : accessible }); onEditStep?.('tree'); };

  return (
    <section data-wiz-step="find" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-text-primary">Which catalogs should Inspire look in?</h2>
        <p className="mt-1 text-sm text-text-secondary">{PRODUCTION_CATALOG_ADVICE}</p>
        <p className="mt-1 text-sm text-text-secondary">{NO_DATA_ROWS_NOTE}</p>
      </div>
      <DevWarnings picks={picked.map((name) => ({ kind: 'catalog', name }))} />
      <CatalogGrid apiFetch={apiFetch} warehouseId={settings?.warehouseId || ''} picked={picked} onPick={toggle} onLoaded={onLoaded} />
      <button type="button" onClick={go} disabled={!accessible.length} className="glow-focus inline-flex items-center gap-2 rounded-lg bg-db-red-solid hover:bg-db-red-solid-hover px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">
        <Sparkles size={16} aria-hidden /> Find suitable for me
      </button>
    </section>
  );
}
