import { useMemo } from 'react';
import ModalDialog from '../ModalDialog';
import { formatDuration } from '../../lib/formatWhen';
import { aiWording } from '../../lib/aiWording';
import { stageLabel } from '../../lib/runPhases';

// REQ-511 Monitor C (F186), REQ-555/REQ-1555: how long each stage worked. A stage's steps are saved one by one, so the gap between two
// saves is busy time only when it is short; a gap longer than IDLE_GAP_MS is the run waiting (a queue, a retry, another stage) and is not counted.
export const IDLE_GAP_MS = 2 * 60 * 1000;
export function stageDurationsOf(steps) {
  const stages = new Map();
  for (const s of Array.isArray(steps) ? steps : []) {
    const at = Date.parse(s.last_updated);
    if (Number.isNaN(at)) continue;
    const name = stageLabel(s.stage_name) || 'Pipeline'; // REQ-1556: one label per stage
    if (!stages.has(name)) stages.set(name, []);
    stages.get(name).push(at);
  }
  return [...stages.entries()].map(([name, times]) => {
    times.sort((a, b) => a - b);
    let ms = 0;
    for (let i = 1; i < times.length; i++) if (times[i] - times[i - 1] <= IDLE_GAP_MS) ms += times[i] - times[i - 1];
    return { name, first: times[0], ms };
  }).sort((a, b) => a.first - b.first).map(({ name, ms }) => ({ name, ms }));
}

export default function StageDurationsDialog({ steps, elapsed, onClose }) {
  const rows = useMemo(() => stageDurationsOf(steps), [steps]);
  return (
    <ModalDialog titleId="stage-durations-title" title="Stage durations" onClose={onClose} widthClass="max-w-md">
      {elapsed && <p className="text-sm text-text-secondary">The whole run: <span className="font-medium text-text-primary tabular-nums">{elapsed}</span></p>}
      {rows.length === 0 ? <p className="text-sm text-text-secondary">No stage has saved a step yet.</p> : (
        <ul role="list" className="divide-y divide-border text-sm">
          {rows.map((r) => (
            <li key={r.name} className="flex items-center justify-between gap-3 py-2">
              <span className="min-w-0 break-words text-text-primary">{aiWording(r.name)}</span>
              <span className="shrink-0 tabular-nums text-text-secondary">{r.ms > 0 ? formatDuration(r.ms) : 'under a second'}</span>
            </li>
          ))}
        </ul>
      )}
    </ModalDialog>
  );
}
