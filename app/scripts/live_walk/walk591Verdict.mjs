// REQ-591: "the run is still working" is read from the board itself. ArrivingNow (frontend/src/components/monitor/ArrivingNow.jsx) titles its
// section "Arriving now" while the run is incomplete and "Use cases" once it is complete, so the heading is the signal. The page body also holds
// step and card text ("Completed", "Finished") while a run is working, so a body-wide word scan reports a live run as finished.
export const LIVE_SECTION = 'section[aria-label="Arriving now"]';
export function runFinishedFailure(liveSectionCount) {
  return liveSectionCount > 0 ? null : 'run already finished: the board no longer reads "Arriving now", so it cannot show a card streamed while it works';
}
