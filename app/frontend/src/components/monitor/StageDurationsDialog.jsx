import { useEffect, useMemo, useState } from 'react';
import ModalDialog from '../ModalDialog';
import BusyNote from '../BusyNote';
import { formatDuration } from '../../lib/formatWhen';
import { aiWording } from '../../lib/aiWording';
import { stageLabel } from '../../lib/runPhases';
import { slowSteps } from '../../lib/slowStep';

// REQ-511 Monitor C (F186), REQ-555/REQ-1555: how long each stage worked, from the step ledger's start and end of every step (busy time, overlaps counted once).
export function stageDurationsOf(stages) {
  const merged = new Map();
  for (const s of Array.isArray(stages) ? stages : []) {
    const name = stageLabel(s.name) || 'Pipeline'; // REQ-1556: one label per stage
    merged.set(name, (merged.get(name) || 0) + (Number(s.ms) || 0));
  }
  return [...merged.entries()].map(([name, ms]) => ({ name, ms }));
}

export function StageDurationsBody({ stages, elapsed }) {
  const rows = useMemo(() => stageDurationsOf(stages), [stages]);
  const slow = useMemo(() => slowSteps(rows.map((r) => ({ name: r.name, seconds: r.ms / 1000 }))), [rows]);
  return (
    <>
      {elapsed && <p className="text-sm text-text-secondary">The whole run: <span className="font-medium text-text-primary tabular-nums">{elapsed}</span></p>}
      {slow.length > 0 && <p className="text-sm text-text-primary">Far slower than the other stages: {slow.map((n) => aiWording(n)).join(', ')}.</p>}
      {stages === null ? <BusyNote text="Reading the stage times" /> : rows.length === 0 ? <p className="text-sm text-text-secondary">No stage has recorded its work time yet.</p> : (
        <ul role="list" className="divide-y divide-border text-sm">
          {rows.map((r) => (
            <li key={r.name} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 break-words text-text-primary">{aiWording(r.name)}</span>
              <span className="shrink-0 tabular-nums text-text-secondary">{r.ms > 0 ? formatDuration(r.ms) : 'under a second'}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function StageDurationsDialog({ query, apiFetch, elapsed, onClose }) {
  const [stages, setStages] = useState(null);
  useEffect(() => {
    let alive = true;
    apiFetch(`/api/inspire/stage-durations?${query}`).then((r) => { if (alive) setStages(r.stages || []); }).catch(() => { if (alive) setStages([]); });
    return () => { alive = false; };
  }, [apiFetch, query]);
  return (
    <ModalDialog titleId="stage-durations-title" title="Stage durations" onClose={onClose} widthClass="max-w-md">
      <StageDurationsBody stages={stages} elapsed={elapsed} />
    </ModalDialog>
  );
}
