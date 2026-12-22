// REQ-521: the Request Access button at the top of the Start picker, and the result line per object after a send.
import { useState } from 'react';
import { canReadNow, requestAccessFor } from '../lib/accessRequest';
import { otherRequestLinks, requestFormLink } from '../lib/accessRequestText';
import { splitTechnical } from '../lib/plainText';
import RequestSteps from './RequestSteps';
import CheckAccessNow from './CheckAccessNow';

const lineOf = (r) => {
  const where = (Array.isArray(r.destinations) ? r.destinations.filter(Boolean) : []).join(', ');
  const reason = String(r.reason || '').trim();
  if (r.for === 'inspire') return r.sent ? `${r.full_name}: Request for go/inspire sent to ${where}` : `${r.full_name}: Request for go/inspire not sent: ${reason}`;
  return r.sent ? `${r.full_name}: Request sent to ${where}` : `${r.full_name}: Not sent: ${reason}`;
};

// The grant lines of a request that could not go out, with a Copy button.
function CopyBlock({ name, statements }) {
  const [copied, setCopied] = useState(false);
  const text = statements.join('\n');
  const copy = () => { Promise.resolve(navigator.clipboard?.writeText(text)).then(() => setCopied(true), () => {}); };
  return (
    <div data-access-request-copy={name} className="rounded-md bg-bg-subtle p-2 space-y-1">
      <pre className="whitespace-pre-wrap break-all font-mono text-xs text-text-primary">{text}</pre>
      <button data-variant="secondary" type="button" onClick={copy} className="px-2 py-0.5 rounded-md text-xs font-semibold border border-border hover:border-border-strong">{copied ? 'Copied' : 'Copy'}</button>
    </div>
  );
}

const noRequest = (why) => `No request was sent: ${why}`;

// objects: the picked [{type, full_name}]. onSent(fullNames): the objects that went, to be unpicked.
export default function RequestAccessBar({ objects, onSent }) {
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState([]);
  const [failure, setFailure] = useState('');
  const [readNow, setReadNow] = useState(new Set());

  const send = async () => {
    setBusy(true);
    setFailure('');
    try {
      const body = await requestAccessFor(objects);
      const rows = Array.isArray(body?.results) ? body.results : null;
      if (!rows) {
        setResults([]);
        setFailure(noRequest(String(body?.error || body?.reason || 'No answer.')));
      } else {
        setResults(rows);
        // An object is unpicked only when every one of its rows went: a refused row keeps it picked.
        const names = [...new Set(rows.map((r) => r.full_name))];
        onSent(names.filter((n) => rows.filter((r) => r.full_name === n).every((r) => r.sent)));
      }
    } catch (err) {
      setResults([]);
      setFailure(noRequest(splitTechnical(err?.message || String(err)).plain));
    } finally {
      setBusy(false);
    }
  };

  // c36: Try again only re-checks whether the person can read the named objects now (never sends again); a readable one says so.
  const recheck = async (picked) => {
    const got = await canReadNow(picked).catch(() => null);
    setReadNow((had) => new Set([...had, ...(got?.results || []).filter((r) => r.readable).map((r) => r.full_name)]));
  };
  const refusedRows = results.filter((r) => !r.sent && r.url).filter((r, i, all) => all.findIndex((o) => o.full_name === r.full_name) === i);
  const refused = requestFormLink(refusedRows);
  const pageOf = (r) => otherRequestLinks(refusedRows).find((l) => l.full_name === r.full_name && l.for === r.for);
  const openPage = (url) => window.open(url, '_blank');
  const tryAgain = (picked, primary) => <button data-variant="secondary" type="button" onClick={() => recheck(picked)} disabled={busy} className={`px-3 py-1.5 rounded-md text-xs font-semibold border ${primary ? 'border-db-red bg-db-red-50 text-db-red-fg' : 'border-border hover:border-border-strong'} disabled:opacity-60`}>Try again</button>;
  if (!objects.length && !results.length && !failure) return null;
  return (
    <div className="mb-3 space-y-1">
      <div className="flex flex-wrap gap-2">
      {refused && (
        <button data-variant="secondary" type="button" onClick={() => openPage(refused.url)} className="px-3 py-1.5 rounded-md text-xs font-semibold border border-db-red bg-db-red-50 text-db-red-fg">Open the Permissions page</button>
      )}
      {!refused && objects.length > 0 && (
        <button data-variant="secondary"
          type="button"
          onClick={send}
          disabled={busy}
          className="px-3 py-1.5 rounded-md text-xs font-semibold border border-db-red/30 bg-db-red-50 text-db-red-fg hover:border-db-red disabled:opacity-60"
        >
          {busy ? 'Sending...' : 'Request Access'}
        </button>
      )}
      {results.length > 0 && tryAgain(results, !refused && results.every((r) => r.sent))}
      </div>
      {refused && <RequestSteps name={refused.full_name} reason={refused.reason} />}
      {failure && <p className="text-xs text-error-fg">{failure}</p>}
      {results.some((r) => r.sent) && <CheckAccessNow />}
      {results.map((r) => { const can = r.for !== 'inspire' && readNow.has(r.full_name); return (
        <div key={`${r.full_name}|${r.for || 'person'}`} className="space-y-1">
          <div data-access-request-row={r.full_name} className="flex flex-wrap items-center gap-2">
            <p data-access-request-object={r.full_name} data-access-request-for={r.for || 'person'} className={`text-xs ${r.sent || can ? 'text-success-fg' : 'text-warning-fg'}`}>{can ? `You can read ${r.full_name} now` : lineOf(r)}</p>
            {!can && tryAgain([r])}
            {!can && pageOf(r) && <button data-variant="secondary" type="button" data-access-request-page={r.full_name} aria-label={`Open the Permissions page of ${r.full_name}`} onClick={() => openPage(pageOf(r).url)} className="text-xs underline text-text-primary">Open its Permissions page</button>}
          </div>
          {!r.sent && Array.isArray(r.statements) && r.statements.length > 0 && <CopyBlock name={r.full_name} statements={r.statements} />}
        </div>
      ); })}
    </div>
  );
}
