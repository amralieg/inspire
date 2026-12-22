// c33 (REQ-577), REQ-593 W4/W5: Find suitable data for me. The catalogs as a Catalog | Access grid (catalog level only); "Find suitable for me" moves on to
// the classification step with the ticked accessible catalogs (none ticked = every accessible catalog).
// Props (lib/startWizard.js): draft, setDraft, settings, apiFetch, onReady, onEditStep.
import { useCallback, useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { NO_DATA_ROWS_NOTE, PRODUCTION_CATALOG_ADVICE } from '../../lib/startWizard';
import Button from '../ui/Button';
import { findScope } from '../../lib/findScope';
import CatalogGrid from './CatalogGrid';
import DevWarnings from './DevWarnings';

export default function FindDataStep({ draft, setDraft, settings, apiFetch, onReady, onEditStep, catalogCache }) {
  const [accessible, setAccessible] = useState([]);
  const picked = Array.isArray(draft?.catalogs) ? draft.catalogs : [];
  const onLoaded = useCallback((rows) => setAccessible(rows.filter((r) => r.accessible).map((r) => r.fullName)), []);

  useEffect(() => { onReady?.(picked.length > 0); }, [onReady, picked.length]);

  const toggle = (name) => setDraft({ catalogs: picked.includes(name) ? picked.filter((n) => n !== name) : [...picked, name] });
  const go = () => { setDraft({ scopeCatalogs: findScope(picked, accessible) }); onEditStep?.('tree'); };

  return (
    <section data-wiz-step="find" className="space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-text-primary">Which catalogs should go/inspire look in?</h2>
        <p className="mt-1 text-sm text-text-secondary">{PRODUCTION_CATALOG_ADVICE}</p>
        <p className="mt-1 text-sm text-text-secondary">{NO_DATA_ROWS_NOTE}</p>
      </div>
      <DevWarnings picks={picked.map((name) => ({ kind: 'catalog', name }))} />
      <CatalogGrid apiFetch={apiFetch} warehouseId={settings?.warehouseId || ''} picked={picked} onPick={toggle} onLoaded={onLoaded} cache={catalogCache} />
      <Button onClick={go} disabled={!accessible.length} className="gap-2 transition-none!">
        <Sparkles size={16} aria-hidden /> Find suitable for me
      </Button>
    </section>
  );
}
