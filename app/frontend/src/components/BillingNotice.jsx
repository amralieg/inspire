import React, { useState } from 'react';
import { copyText } from '../lib/clipboard';

/** REQ-456: the one notice of the Review list when the App cannot read billing: the exact GRANT and Copy. Cards say nothing about it. */
export default function BillingNotice({ read }) {
  const [copied, setCopied] = useState(false);
  if (!read || read.state !== 'denied') return null;
  const statements = (Array.isArray(read.permissions) ? read.permissions : []).flatMap((p) => p?.statements || []);
  const copy = async () => {
    try { await copyText(statements.join('\n')); setCopied(true); } catch { setCopied(false); }
  };
  return (
    <div data-billing-notice="" role="status" className="mb-2 rounded-lg border border-border bg-surface-secondary px-4 py-2 text-xs text-text-secondary">
      <p>{read.message || 'DBUs need the App to read the billing table.'} A metastore admin can run:</p>
      {statements.length > 0 && (
        <div className="mt-1 flex items-start gap-2">
          <pre className="min-w-0 flex-1 whitespace-pre-wrap break-words font-mono">{statements.join('\n')}</pre>
          <button type="button" onClick={copy} className="shrink-0 font-medium text-text-primary hover:underline">{copied ? 'Copied' : 'Copy'}</button>
        </div>
      )}
    </div>
  );
}
