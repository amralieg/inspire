// REQ-591: "the run is still working" is read from the board itself. ArrivingNow (frontend/src/components/monitor/ArrivingNow.jsx) titles its
// section "Arriving now" while the run is incomplete and "Use cases" once it is complete, so the heading is the signal. The page body also holds
// step and card text ("Completed", "Finished") while a run is working, so a body-wide word scan reports a live run as finished.
export const LIVE_SECTION = 'section[aria-label="Arriving now"]';
export function runFinishedFailure(liveSectionCount) {
  return liveSectionCount > 0 ? null : 'run already finished: the board no longer reads "Arriving now", so it cannot show a card streamed while it works';
}

export function streamingVerdict({ firstCardSeconds = null, runStillRunningAtFirstCard = null, error = null } = {}, { budgetSeconds = Infinity } = {}) {
  if (error) return { colour: 'RED', why: `the launch failed: ${error}` };
  if (firstCardSeconds === null) return { colour: 'AMBER', why: 'no use case card streamed onto the board in the wait window' };
  if (runStillRunningAtFirstCard !== true) return { colour: 'AMBER', why: 'the first card was seen only after the run had finished, so nothing streamed while it worked' };
  if (firstCardSeconds > budgetSeconds) return { colour: 'AMBER', why: `the first card streamed after ${firstCardSeconds}s, over the ${budgetSeconds}s budget` };
  return { colour: 'GREEN', why: `the first card streamed after ${firstCardSeconds}s while the run was still working` };
}
