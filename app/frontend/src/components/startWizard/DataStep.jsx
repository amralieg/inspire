// REQ-577, REQ-578, REQ-587: the Data step of the earlier flow (Let me choose): the catalog and table picker that the shell's LaunchPage draws into
// `slot`. Find or choose is asked on W2 (DiscoverKindStep) and the find path has its own guided steps, so this step shows the picker only.
import { PRODUCTION_CATALOG_ADVICE } from '../../lib/startWizard';
import DevWarnings, { scopePicks } from './DevWarnings';

export default function DataStep({ launchParams, setSlot }) {
  return (
    <section data-wiz-step="data" className="space-y-4">
      <h3 className="text-base font-bold text-text-primary">Which data should Inspire use?</h3>
      <p data-production-advice="" className="text-sm text-text-secondary">{PRODUCTION_CATALOG_ADVICE}</p>
      <DevWarnings picks={scopePicks(launchParams?.()['01_uc_metadata'])} />
      <div ref={setSlot} data-wiz-picker="" />
    </section>
  );
}
