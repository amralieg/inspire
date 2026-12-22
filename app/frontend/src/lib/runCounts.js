import { qualityBarCountsOf } from './useCaseFields.js';
import { mvpsLiveCount } from './implementWizard.js';
import { acceptView } from './startWizard.js';

// c35 (REQ-766): the one place a run's counts come from. Results, Overview, the footnote and the effort saved read this, from one list
// (the run's active use cases), so they agree and stay the same on every load. mvpsLive is null while the MVP history loads.
export function runCountsOf(list, { archived = () => false, valued = () => false, mvpState = () => null, mvpsLoaded = true } = {}) {
  const active = (Array.isArray(list) ? list : []).filter((uc) => uc && !archived(uc));
  return { useCases: active.length, ...qualityBarCountsOf(active), valued: active.filter(valued).length, notWorkedOut: active.filter((uc) => !valued(uc)).length, mvpsLive: mvpsLiveCount(active.map(mvpState), mvpsLoaded) };
}

// C36-W8-02: the typed use-case count of a Match run that is read but not yet accepted (null otherwise), for the header's "waiting for Accept".
export const matchWaiting = (match) => (match && match.state !== 'none' && Array.isArray(match.inputs) && match.inputs.length && acceptView(match, null).showAccept ? match.inputs.length : null);

// REQ-1552: a use case counts as valued the moment the running value run has finished it (doneIds), before the server totals refetch,
// so the header's "Value calculated n of N" never trails the run bar's "n of N calculated".
export const VALUED_STATUSES = ['calculated', 'estimated', 'measured'];
export const valuedNowOf = (doneIds, totals, idOf) => (uc) => doneIds.has(String(idOf(uc))) || VALUED_STATUSES.includes(totals?.use_cases?.[idOf(uc)]?.status);
