export const runTitle = (runInfo) => String(runInfo?.run_name || '').trim();
export const monitorHeading = (runInfo) => runTitle(runInfo) || 'Monitor';

export function monitorMenuItems({ showcase, sessionId, hasSession, onOpenRuns, totalCount, isFailed, isComplete, canRunAgain, hasPrimary, busy, runAgain, openLog, openDurations }) {
  const items = [];
  if (!showcase && sessionId && onOpenRuns) items.push({ label: 'All runs of this session', onSelect: onOpenRuns });
  if (!showcase && hasSession) items.push({ label: 'Run log', onSelect: openLog });
  if (totalCount > 0) items.push({ label: 'Stage durations', onSelect: openDurations });
  if (isFailed && canRunAgain && !hasPrimary) items.push({ label: 'Run again', onSelect: () => { if (!busy) runAgain(); } });
  if (isComplete && canRunAgain) items.push({ label: 'Start a new run', onSelect: () => { if (!busy) runAgain(); } });
  return items;
}
