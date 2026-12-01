// REQ-577, REQ-578, REQ-587, REQ-593 W3/W6: the Data step of the choose flow ("I'll choose myself"): one Object | Access grid at the dialog's full width,
// catalogs opening to schemas and tables. What the person ticks is draft.chosen (catalog, catalog.schema or catalog.schema.table names).
// The launch reads draft.chosen (LaunchPage takes it as wiz.chosen); the old picker no longer shows here.
import { PRODUCTION_CATALOG_ADVICE } from '../../lib/startWizard';
import CatalogGrid from './CatalogGrid';
import DevWarnings from './DevWarnings';

export default function DataStep({ draft, setDraft, apiFetch, settings, setSlot, catalogCache }) {
  const chosen = Array.isArray(draft?.chosen) ? draft.chosen : [];
  const pick = (name) => setDraft({ chosen: chosen.includes(name) ? chosen.filter((n) => n !== name) : [...chosen, name] });
  return (
    <section data-wiz-step="data" className="w-full space-y-4">
      <h3 className="text-base font-bold text-text-primary">Which data should Inspire use?</h3>
      <p data-production-advice="" className="text-sm text-text-secondary">{PRODUCTION_CATALOG_ADVICE}</p>
      <DevWarnings picks={chosen.filter((n) => n.split('.').length < 3).map((name) => ({ kind: name.includes('.') ? 'schema' : 'catalog', name }))} />
      <div ref={setSlot} />
      {apiFetch && <CatalogGrid apiFetch={apiFetch} warehouseId={settings?.warehouseId || ''} deep cache={catalogCache} head="Object" picked={chosen} onPick={pick} />}
    </section>
  );
}
