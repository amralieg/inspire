import { useMemo } from 'react';
import ModalDialog from '../ModalDialog';
import { formatDuration } from '../../lib/formatWhen';
import { aiWording } from '../../lib/aiWording';
import { stageDurationsOf } from '../../lib/stageDurations';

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
