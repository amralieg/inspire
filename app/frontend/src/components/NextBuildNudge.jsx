import { useState } from 'react';
import { ArrowRight, X } from 'lucide-react';

// REQ-554 (Amr P004): after a run or a build finishes, one calm, dismissible line suggests the next best use case to build.
// No modal. A dismissal is remembered per run in localStorage. `next` is { id, name, unbuilt } from buildNextOf; `onOpen(id)` opens it.
export const nudgeKey = (runKey) => `inspire.nextBuildNudge.${runKey || 'run'}`;
const dismissed = (key) => { try { return localStorage.getItem(key) === '1'; } catch { return false; } };

export default function NextBuildNudge({ next, runKey = '', onOpen }) {
  const key = nudgeKey(runKey);
  const [gone, setGone] = useState(() => dismissed(key));
  if (gone || !next?.id) return null;
  const close = () => { try { localStorage.setItem(key, '1'); } catch { /* storage blocked: dismissed for this view only */ } setGone(true); };
  return (
    <div data-next-build-nudge="" role="status" className="border-b border-border bg-bg-subtle">
      <div className="mx-auto flex max-w-screen-xl flex-wrap items-center justify-center gap-x-3 gap-y-1 px-4 py-1.5 text-caption text-text-secondary">
        <span>{`Next best use case to build: ${next.name || next.id}`}</span>
        <button data-variant="secondary" type="button" data-next-build-open={next.id} onClick={() => onOpen?.(next.id)} className="inline-flex items-center gap-1 font-semibold text-db-red-fg hover:underline glow-focus">
          Open <ArrowRight size={14} aria-hidden />
        </button>
        <button data-variant="secondary" type="button" data-next-build-dismiss="" aria-label="Dismiss" onClick={close} className="rounded p-1 text-text-tertiary hover:bg-surface glow-focus"><X size={14} aria-hidden /></button>
      </div>
    </div>
  );
}
