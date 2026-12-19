// REQ-579: on the Monitor of a Match run, one box per input use case with its match progress (MATCH_PROGRESS_TEXT) read from the run's
// step rows (stage 'Match Use Cases', step 'Match <input_no>'). Renders nothing when match/result is state none (not a Match run).
// Props: { settings, sessionId, runId, apiFetch, steps } (steps are the Monitor's own step rows).
import { useEffect, useRef, useState } from 'react';
import { MATCH_PROGRESS, MATCH_PROGRESS_TEXT, MATCH_STAGE, VERDICT_TEXT, matchStepName } from '../../lib/startWizard';
import { readMatch } from '../../lib/matchClient';
import { Piece } from './MatchResultsPanel';

const POLL_MS = 15000;
const NONE_POLLS = 20; // state 'none' also polls (the agent writes the inputs after the run starts), bounded so a non-Match run stops asking
const TONE = { matched: 'border-success text-success-fg', 'partly matched': 'border-info text-info-fg', 'not matched': 'border-db-red text-db-red-fg',
  matching: 'border-warning text-warning-fg', waiting: 'border-warning text-warning-fg' };
const RANK = { matched: 0, 'partly matched': 1, matching: 2, waiting: 2, 'not matched': 3 };
const VERDICT_PROGRESS = { full: 'matched', partial: 'partly matched', none: 'not matched' };

const resultOf = (row) => {
  const raw = row && row.result_json;
  // The status route sends result_json already read (exact ids); text here is not JSON the App can read, so it shows no result.
  return raw && typeof raw === 'object' ? raw : {};
};
const atOf = (row, result) => { const t = Date.parse(result.event_at || row.last_updated || ''); return Number.isFinite(t) ? t : 0; };

// The latest step row of this input decides; sub_step names back up a result_json without a status. RC7W-D2-02: the agent stores the
// step as "Inspire is working on match <n>", so a row is this input's by the input_no in its result_json.
function progressOf(steps, inputNo) {
  const mine = (steps || []).filter((r) => r && r.stage_name === MATCH_STAGE).map((row) => ({ row, result: resultOf(row) }))
    .filter(({ row, result }) => String(result.input_no ?? '') === String(inputNo) || row.step_name === matchStepName(inputNo));
  if (!mine.length) return null;
  const { row, result } = mine.reduce((a, b) => (atOf(b.row, b.result) >= atOf(a.row, a.result) ? b : a));
  const sub = String(row.sub_step_name || '').toLowerCase();
  let status = String(result.status || '').toLowerCase();
  if (!MATCH_PROGRESS.includes(status)) status = sub === 'error' ? 'not matched' : (sub === 'complete' ? (VERDICT_PROGRESS[result.verdict] || 'matched') : 'matching');
  return { status, confidence: result.confidence, error: result.error };
}

export default function MatchMonitorBoxes({ settings, sessionId, runId, apiFetch, steps }) {
  const [match, setMatch] = useState(null);
  const [open, setOpen] = useState({});
  const fetchRef = useRef(apiFetch);
  fetchRef.current = apiFetch;
  const inspireDatabase = settings && settings.inspireDatabase;
  const warehouseId = settings && settings.warehouseId;

  useEffect(() => {
    if (!sessionId || !inspireDatabase || !warehouseId) return undefined;
    let stop = false;
    let timer = null;
    let first = true;
    let nones = 0;
    const load = async () => {
      if (!first && document.hidden) { timer = setTimeout(load, POLL_MS); return; }
      first = false;
      let next = null;
      try { next = await readMatch(fetchRef.current, { inspire_database: inspireDatabase, warehouse_id: warehouseId, session_id: String(sessionId), run_id: runId }); } catch { next = null; }
      if (stop) return;
      if (next) setMatch(next);
      if (next && next.state === 'none') nones += 1;
      if (!next || next.state === 'running' || (next.state === 'none' && nones < NONE_POLLS)) timer = setTimeout(load, POLL_MS);
    };
    load();
    return () => { stop = true; if (timer) clearTimeout(timer); };
  }, [sessionId, runId, inspireDatabase, warehouseId]);

  if (!match || match.state === 'none' || !(match.inputs || []).length) return null;
  const foundOf = (no) => {
    const report = (match.reports || []).find((r) => r.input_no === no);
    return progressOf(steps, no)
      || (report && VERDICT_PROGRESS[report.verdict] ? { status: VERDICT_PROGRESS[report.verdict], confidence: report.confidence } : null)
      || { status: 'waiting' };
  };
  const ready = new Map(match.inputs.map((u) => [u.input_no, foundOf(u.input_no)]));
  const inputs = [...match.inputs].sort((a, b) => RANK[ready.get(a.input_no).status] - RANK[ready.get(b.input_no).status] || a.input_no - b.input_no);
  return (
    <section aria-label="Use cases being matched" data-match-boxes="" className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {inputs.map((u) => {
        const found = ready.get(u.input_no);
        const report = (match.reports || []).find((r) => r.input_no === u.input_no);
        const showConfidence = (found.status === 'matched' || found.status === 'partly matched') && found.confidence != null;
        const pieces = (report && report.pieces) || [];
        const verdict = report && VERDICT_TEXT[report.verdict];
        return (
          <div key={u.input_no} data-match-box={u.input_no} className="rounded-xl border border-border bg-surface p-3">
            <p className="text-sm font-medium text-text-primary">{u.name}</p>
            {u.description && !String(u.description).includes(u.name) ? <p className="mt-0.5 text-xs text-text-secondary">{u.description}</p> : null}
            <p className={`mt-2 inline-block rounded-full border px-2 py-0.5 text-xs ${TONE[found.status]}`}>
              <span data-match-status={found.status}>{MATCH_PROGRESS_TEXT[found.status]}</span>
              {showConfidence ? <span className="text-text-secondary"> . {found.confidence}% sure</span> : null}
            </p>
            {verdict ? <p className="mt-1 text-xs text-text-secondary">{verdict} . {report.confidence}% sure</p> : null}
            {pieces.length ? (
              <button data-variant="secondary" type="button" aria-expanded={!!open[u.input_no]} className="mt-1 block text-xs text-db-red-fg"
                onClick={() => setOpen((o) => ({ ...o, [u.input_no]: !o[u.input_no] }))}>{open[u.input_no] ? 'Hide pieces' : `Show ${pieces.length} pieces`}</button>
            ) : null}
            {open[u.input_no] ? <ul className="mt-2 grid gap-2">{pieces.map((p) => <Piece key={p.piece_no} report={report} piece={p} />)}</ul> : null}
            {found.status === 'not matched' && found.error ? <p className="mt-1 text-xs text-db-red-fg">{String(found.error)}</p> : null}
          </div>
        );
      })}
    </section>
  );
}
