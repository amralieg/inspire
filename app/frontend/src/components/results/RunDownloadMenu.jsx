import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Download, Loader2 } from 'lucide-react';
import { makeApiFetch, makeApiPostJson } from '../../lib/apiClient';
import { RUN_DOWNLOADS, runDownload } from '../../lib/docgen/runDownload';

// GR-4 (REQ-632): one Download menu for a run, on each Runs page row and in the Review run header.
export default function RunDownloadMenu({ sessionId, session, settings, label }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const [problem, setProblem] = useState('');
  const { token, databricksHost, showcase = '' } = settings;
  const net = useMemo(() => ({ apiFetch: makeApiFetch({ token, databricksHost, showcase }), apiPostJson: makeApiPostJson({ token, databricksHost, showcase }) }), [token, databricksHost, showcase]);
  const panelRef = useRef(null);
  // The panel is end-aligned under its button; when that runs past either window edge it is shifted back inside.
  useLayoutEffect(() => {
    const el = panelRef.current;
    if (!open || !el) return;
    const { left, right } = el.getBoundingClientRect();
    const vw = document.documentElement.clientWidth;
    el.style.transform = left < 8 ? `translateX(${8 - left}px)` : right > vw - 8 ? `translateX(${vw - 8 - right}px)` : '';
  }, [open]);
  const pick = async (kind) => {
    if (busy) return;
    setBusy(kind); setProblem('');
    try { await runDownload({ kind, sessionId, session, settings, ...net }); setOpen(false); } catch (e) { setProblem(e?.message || 'The file could not be made.'); }
    setBusy('');
  };
  return (
    <div data-run-download="" className="relative z-10 inline-block" onClick={(e) => e.stopPropagation()} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
      <button data-variant="secondary" type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-sm font-medium text-text-primary hover:bg-bg-subtle">
        <Download size={14} aria-hidden /> Download <ChevronDown size={14} aria-hidden />
      </button>
      {open && (
        <div ref={panelRef} role="menu" aria-label="Download this run" className="absolute end-0 top-full z-drawer mt-1 min-w-[14rem] rounded-md border border-border bg-surface py-1 shadow-lg">
          {RUN_DOWNLOADS.map(({ kind, label: text }) => (
            <button data-variant="secondary" key={kind} type="button" role="menuitem" data-run-download-kind={kind} aria-disabled={busy ? 'true' : undefined} onClick={() => pick(kind)}
              className="flex w-full items-center justify-between gap-2 px-3 py-1.5 text-start text-sm text-text-primary hover:bg-bg-subtle focus:bg-bg-subtle focus:outline-none">
              {text}{busy === kind && <Loader2 size={14} aria-hidden className="animate-spin motion-reduce:animate-none" />}
            </button>
          ))}
          {problem && <p role="alert" className="px-3 py-1.5 text-xs text-error-fg">{problem}</p>}
        </div>
      )}
    </div>
  );
}
