// Real Discover completion: the job line left Running/Queued/Pending, or the session row says finished (completed_on set AND 100%).
// A placeholder row ('done', 1%, completed_on null) is a running session, never a finished one.
export const WAIT_CAP_MIN = 85; // job cap is 5400s = 90 min
export function discoverEnded(jobLine, row) {
  if (jobLine && jobLine !== '?' && !/Running|Queued|Pending|Waiting|Starting/i.test(jobLine)) return jobLine;
  if (row && row.completed_on && Number(row.completed_percent) >= 100) return 'Succeeded (session finished)';
  return '';
}
// M02 passes when the job line ends well; the Monitor job line reads Succeeded, Finished or Terminated.
export const discoverOk = (end) => /Succe|Terminated|Finished/i.test(end || '');
