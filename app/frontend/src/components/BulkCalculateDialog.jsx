import { useState } from 'react';
import ModalDialog from './ModalDialog';
import { plural } from '../lib/plural';

// REQ-784: asked only when some of the ticked use cases already have a value. The safe choice (only those with no value) is the default.
export default function BulkCalculateDialog({ total, have, edited, onCancel, onStart }) {
  const [all, setAll] = useState(false);
  const none = total - have;
  const opt = (on) => `flex cursor-pointer items-start gap-2 rounded-lg border p-2 text-start ${on ? 'border-primary-solid bg-bg-subtle' : 'border-border'}`;
  return (
    <ModalDialog titleId="bulk-calc-title" title={`Calculate value for ${total} use cases`} onClose={onCancel} dialogAttrs={{ 'aria-label': 'Calculate value' }}
      footer={<>
        <button data-variant="secondary" type="button" onClick={onCancel} className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold text-text-primary hover:bg-bg-subtle">Cancel</button>
        <button type="button" onClick={() => onStart(all)} className="rounded-md bg-primary-solid px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-solid-hover">Calculate {all ? total : none}</button>
      </>}>
      <p className="text-sm text-text-primary text-start">{have} of them already have a value, {edited} of those edited by you.</p>
      <label className={opt(!all)}>
        <input type="radio" name="bulk-calc" checked={!all} onChange={() => setAll(false)} className="mt-1" />
        <span className="text-sm"><b>Only the {none} with no value</b><br /><span className="text-text-secondary">Keeps the {plural(have, 'value')} as they are.</span></span>
      </label>
      <label className={opt(all)}>
        <input type="radio" name="bulk-calc" checked={all} onChange={() => setAll(true)} className="mt-1" />
        <span className="text-sm"><b>All {total}, from the defaults</b><br /><span className="text-text-secondary">Replaces the {have} values, including your {edited} edits. Each old value stays in its history.</span></span>
      </label>
    </ModalDialog>
  );
}
