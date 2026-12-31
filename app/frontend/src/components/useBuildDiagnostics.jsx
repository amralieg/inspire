import { useId, useState } from 'react';
import { Bug, Check, Copy, ExternalLink } from 'lucide-react';
import { copyText } from '../lib/clipboard';
import { PlainMessage } from './TechnicalDetails';
import ModalDialog from './ModalDialog';
import BusyNote from './BusyNote';
import { REPORT_ISSUE_NOTE, newIssueUrl } from '../lib/issues';

const BUTTON_CLASS = 'shrink-0 inline-flex h-8 items-center justify-center gap-1.5 px-3 rounded-lg whitespace-nowrap text-xs font-semibold border border-border bg-surface text-text-primary hover:bg-bg-subtle disabled:opacity-60';

// One action: Report issue. It copies the report, then shows exactly the text that is copied, with Copy and Open GitHub.
export default function useBuildDiagnostics({ apiFetch, query, enabled = true }) {
  const titleId = useId();
  const [shown, setShown] = useState(null);
  const [copied, setCopied] = useState(false);
  if (!enabled) return null;

  const copy = (text) => { setCopied(false); copyText(text).then(() => setCopied(true), () => setCopied(false)); };
  const open = () => {
    const answer = apiFetch(`/api/inspire/implement/diagnostics?${query}`);
    setCopied(false);
    setShown({ pending: true });
    copyText(answer.then((d) => d.text)).then(() => setCopied(true), () => {});
    answer.then((d) => setShown({ text: d.text, issue: d.issue }), (err) => setShown({ error: `go/inspire could not read the build report: ${err?.message || err}` }));
  };

  return {
    open,
    actions: (
      <>
        <button data-variant="secondary" type="button" data-diagnostics-report="" onClick={open} className={BUTTON_CLASS}>
          <Bug size={14} aria-hidden /> Report issue
        </button>
        {shown && (
          <ModalDialog titleId={titleId} title="Report this issue" onClose={() => setShown(null)} widthClass="max-w-3xl" overlayAttrs={{ 'data-diagnostics-dialog': '' }}
            footer={(
              <>
                <button data-variant="secondary" type="button" data-diagnostics-copy="" disabled={!shown.text} onClick={() => copy(shown.text)} className={BUTTON_CLASS}>
                  {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />} {copied ? 'Copied' : 'Copy'}
                </button>
                <a data-diagnostics-github="" href={newIssueUrl(shown.issue)} target="_blank" rel="noopener noreferrer" className={BUTTON_CLASS}>
                  <ExternalLink size={14} aria-hidden /> Open GitHub
                </a>
              </>
            )}>
            <p className="text-caption text-text-secondary">{REPORT_ISSUE_NOTE}</p>
            {shown.error && <PlainMessage text={shown.error} className="text-error-fg" />}
            {shown.pending && <BusyNote className="text-caption text-text-secondary" text="Reading the build report..." />}
            {shown.text && <pre data-diagnostics-text="" tabIndex={0} aria-label="Report text" className="max-h-[50dvh] overflow-auto whitespace-pre-wrap break-words rounded-lg border border-border bg-bg-subtle p-3 font-mono text-xs text-text-primary">{shown.text}</pre>}
          </ModalDialog>
        )}
      </>
    ),
    note: null,
  };
}
