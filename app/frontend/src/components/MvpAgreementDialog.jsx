import { useId, useState } from 'react';
import { TriangleAlert } from 'lucide-react';
import notice from '../../../shared/mvp_notice.json';
import ModalDialog from './ModalDialog';

export const MVP_NOTICE = notice;

export function MvpAgreementParts({ agreed, onAgree, onCancel, onConfirm }) {
  return {
    body: (
      <>
        <p className="flex items-start gap-2 text-sm text-text-primary"><TriangleAlert size={16} className="mt-0.5 shrink-0 text-warning-fg" aria-hidden /><span data-mvp-text="">{notice.body}</span></p>
        <label className="flex items-start gap-2 text-sm text-text-primary">
          <input type="checkbox" data-mvp-ack="" checked={agreed} onChange={(e) => onAgree(e.target.checked)} className="mt-0.5" />
          <span>{notice.checkbox}</span>
        </label>
      </>
    ),
    footer: (
      <>
        <button type="button" data-variant="secondary" onClick={onCancel} className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-bg-subtle">{notice.cancelLabel}</button>
        <button type="button" data-variant="primary" data-mvp-open="" disabled={!agreed} onClick={onConfirm}
          className="rounded-md bg-primary-solid px-3 py-1.5 text-xs font-semibold text-primary-fg hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50">{notice.openLabel}</button>
      </>
    ),
  };
}

export default function MvpAgreementDialog({ onConfirm, onCancel }) {
  const id = useId();
  const [agreed, setAgreed] = useState(false);
  const { body, footer } = MvpAgreementParts({ agreed, onAgree: setAgreed, onCancel, onConfirm });
  return <ModalDialog titleId={`${id}-t`} title={notice.title} onClose={onCancel} overlayAttrs={{ 'data-mvp-agreement': '' }} footer={footer}>{body}</ModalDialog>;
}

export function useMvpGate() {
  const [pending, setPending] = useState(null);
  const gate = (run) => () => setPending({ run });
  const dialog = pending ? <MvpAgreementDialog onCancel={() => setPending(null)} onConfirm={() => { const { run } = pending; setPending(null); run?.(); }} /> : null;
  return { gate, dialog };
}
