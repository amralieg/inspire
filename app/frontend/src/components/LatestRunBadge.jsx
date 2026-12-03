import { LATEST_RUN_LABEL, isLatestRun } from '../lib/reviewFigures';

export default function LatestRunBadge({ session, latest, business = '', className = '' }) {
  // `latest` (true or false) is the page's own answer; without it the badge falls back to the newest run of the run's business.
  if (!(latest ?? isLatestRun(session))) return null;
  return (
    <span
      data-latest-run=""
      title={business ? `The newest completed run of ${business}, by the date shown` : "The newest completed run, by the date shown"}
      className={`inline-block max-w-[60%] truncate shrink-0rounded-full border border-success/30 bg-success-bg px-2 py-0.5 text-caption font-semibold text-success-fg ${className}`}
    >
      {business ? <>Latest for{' '}<bdi>{business}</bdi></> : LATEST_RUN_LABEL}
    </span>
  );
}
