import { MATCH_PROGRESS, MATCH_STAGE, matchStepName } from './startWizard.js';

export const TILE_RANK = { matched: 0, 'partly matched': 1, matching: 2, waiting: 2, 'not matched': 3 };
export const VERDICT_PROGRESS = { full: 'matched', partial: 'partly matched', none: 'not matched' };

const resultOf = (row) => {
  const raw = row && row.result_json;
  return raw && typeof raw === 'object' ? raw : {};
};
const atOf = (row, result) => { const t = Date.parse(result.event_at || row.last_updated || ''); return Number.isFinite(t) ? t : 0; };

export function progressOf(steps, inputNo) {
  const mine = (steps || []).filter((r) => r && r.stage_name === MATCH_STAGE).map((row) => ({ row, result: resultOf(row) }))
    .filter(({ row, result }) => String(result.input_no ?? '') === String(inputNo) || row.step_name === matchStepName(inputNo));
  if (!mine.length) return null;
  const { row, result } = mine.reduce((a, b) => (atOf(b.row, b.result) >= atOf(a.row, a.result) ? b : a));
  const sub = String(row.sub_step_name || '').toLowerCase();
  let status = String(result.status || '').toLowerCase();
  if (!MATCH_PROGRESS.includes(status)) status = sub === 'error' ? 'not matched' : (sub === 'complete' ? (VERDICT_PROGRESS[result.verdict] || 'matched') : 'matching');
  return { status, confidence: result.confidence, error: result.error };
}

// REQ-764: a finished verdict in the report decides the tile; a step row that only says complete never turns a partial or no match green.
export function tileOf(steps, report, inputNo) {
  const stepped = progressOf(steps, inputNo);
  const verdict = report && VERDICT_PROGRESS[report.verdict] ? { status: VERDICT_PROGRESS[report.verdict], confidence: report.confidence } : null;
  if (stepped && verdict && stepped.status === 'matched' && verdict.status !== 'matched') return { ...stepped, ...verdict };
  return stepped || verdict || { status: 'waiting' };
}

export const sortTiles = (inputs, tiles) => [...inputs].sort((a, b) => TILE_RANK[tiles.get(a.input_no).status] - TILE_RANK[tiles.get(b.input_no).status] || a.input_no - b.input_no);
