import { qualityBarCountsOf } from './useCaseFields.js';
import { mvpsLiveCount } from './implementWizard.js';

// c35 (REQ-766): the one place a run's counts come from. Results, Overview, the footnote and the effort saved read this, from one list
// (the run's active use cases), so they agree and stay the same on every load. mvpsLive is null while the MVP history loads.
export function runCountsOf(list, { archived = () => false, valued = () => false, mvpState = () => null, mvpsLoaded = true } = {}) {
  const active = (Array.isArray(list) ? list : []).filter((uc) => uc && !archived(uc));
  return { useCases: active.length, ...qualityBarCountsOf(active), notWorkedOut: active.filter((uc) => !valued(uc)).length, mvpsLive: mvpsLiveCount(active.map(mvpState), mvpsLoaded) };
}
