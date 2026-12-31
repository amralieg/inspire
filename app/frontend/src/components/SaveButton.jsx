import { useId } from 'react';
import { Loader2 } from 'lucide-react';

// REQ-054: a Save that is disabled says what is missing. `why` is the reason, shown beside the button (and as its tooltip) while it is disabled and not busy.
export default function SaveButton({ busy = false, busyLabel = 'Saving…', disabled = false, why = '', type = 'button', className, children, ...rest }) {
  const reasonId = useId();
  const reason = disabled && !busy && why ? why : '';
  return (
    <>
      <button data-variant="secondary" {...rest} type={type} className={className} disabled={disabled || busy} aria-busy={busy || undefined} data-saving={busy ? '' : undefined}
        title={reason || rest.title} aria-describedby={reason ? reasonId : rest['aria-describedby']}>
        {busy ? <Loader2 size={14} className="animate-spin" aria-hidden /> : null}{busy ? busyLabel : children}
      </button>
      {reason && <span id={reasonId} data-save-why="" className="text-[12px] text-text-secondary">{reason}</span>}
    </>
  );
}
