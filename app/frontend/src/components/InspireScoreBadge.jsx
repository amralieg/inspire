import { createContext, useContext } from 'react';
import { Gauge } from 'lucide-react';
import { BOX, ROW_BOX } from './ValueBox';
import { metricStyle } from '../lib/metricStyle';

// REQ-765: a Match session's Results page provides true; every score label there reads "Inspire match score" (same 0-10 value).
export const MatchScoreContext = createContext(false);
export const useScoreName = () => (useContext(MatchScoreContext) ? 'Inspire match score' : 'Inspire score');

// REQ-631 (supersedes the uncoloured box of REQ-516/524): the score box is blue with the gauge icon in the Review row and the side panel, like the Runs page.
// The row box is the compact size, the side panel box is the card size.
export default function InspireScoreBadge({ score, row = false, avg = false }) {
  const match = useContext(MatchScoreContext);
  if (score == null && !(row && !avg)) return null;
  // REQ-608 results#2: a row with no score says so instead of leaving an empty cell.
  if (score == null) return <div data-score-box="" className={`${ROW_BOX} border-border bg-bg-subtle text-text-tertiary`}><span className="text-caption">Not scored</span></div>;
  return (
    <div className="shrink-0 flex flex-col items-center gap-1">
      <div
        data-score-box=""
        data-metric="score"
        className={`${row ? ROW_BOX : BOX} ${metricStyle('score').box} ${metricStyle('score').fg} shadow-sm`}
        title={match ? 'Inspire match score' : avg ? 'Avg Inspire Score' : 'Inspire composite score'}
      >
        <span className="flex items-center gap-1 text-caption font-bold uppercase tracking-[0.12em] leading-none"><Gauge size={14} aria-hidden="true" />{avg ? 'Avg Inspire' : 'Inspire'}</span>
        <span className={`${row ? 'mt-0.5 text-2xl' : 'mt-1 text-3xl'} font-extrabold tabular-nums leading-none`}>{score.toFixed(1)}</span>
        <span className={`${row ? 'mt-0.5' : 'mt-1'} text-caption`}>{match ? 'match score' : 'score'}</span>
      </div>
    </div>
  );
}
