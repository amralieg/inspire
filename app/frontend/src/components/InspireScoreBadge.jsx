import { Gauge } from 'lucide-react';
import { BOX, ROW_BOX } from './ValueBox';
import { metricStyle } from '../lib/metricStyle';

// REQ-631 (supersedes the uncoloured box of REQ-516/524): the score box is blue with the gauge icon in the Review row and the side panel, like the Runs page.
// REQ-765, REQ-628: the Match score is named "go/inspire match score", never a bare "Inspire".
const MATCH_LABEL = 'go/inspire match score';
// The row box is the compact size, the side panel box is the card size.
export default function InspireScoreBadge({ score, row = false, avg = false, match = false }) {
  if (score == null && !(row && !avg)) return null;
  // REQ-608 results#2: a row with no score says so instead of leaving an empty cell.
  if (score == null) return <div data-score-box="" className={`${ROW_BOX} border-border bg-bg-subtle text-text-tertiary`}><span className="text-caption">Not scored</span></div>;
  return (
    <div className="shrink-0 flex flex-col items-center gap-1">
      <div
        data-score-box=""
        data-metric="score"
        className={`${row ? ROW_BOX : BOX} ${metricStyle('score').box} ${metricStyle('score').fg} shadow-sm`}
        title={match ? `${MATCH_LABEL} (0-10)` : avg ? 'Avg go/inspire Score' : 'go/inspire composite score'}
      >
        <span className="flex flex-wrap items-center justify-center gap-1 text-caption font-bold uppercase tracking-[0.12em] leading-none"><Gauge size={14} aria-hidden="true" />{match ? MATCH_LABEL : avg ? 'Avg go/inspire' : 'go/inspire'}</span>
        <span className={`${row ? 'mt-0.5 text-2xl' : 'mt-1 text-3xl'} font-extrabold tabular-nums leading-none`}>{match ? score : score.toFixed(1)}</span>
        <span className={`${row ? 'mt-0.5' : 'mt-1'} text-caption`}>{match ? 'out of 10' : 'score'}</span>
      </div>
    </div>
  );
}
