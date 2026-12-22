import { useEffect, useRef, useState } from 'react';
import ModalDialog from './ModalDialog';
import { copyStepsText, copyText, grantAsk, grantListKey, groupGrants } from '../lib/permissionBus';
import CheckAccessNow from './CheckAccessNow';
import { canReadNow, checkAccessRequest, offerShown, sendAccessRequest, statementsOf } from '../lib/accessRequest';
import { blockedPageText, groupRequestLinks, linksOfRun, otherRequestLinks, requestFormLink, requestSentText, statementObjects } from '../lib/accessRequestText';
import RequestSteps from './RequestSteps';
import { Loader2 } from 'lucide-react';

const BUTTON = 'inline-flex h-8 items-center justify-center px-3 rounded-lg text-xs font-semibold border border-border bg-surface text-text-primary hover:bg-bg-subtle';
const PRIMARY = 'inline-flex h-8 items-center justify-center px-3 rounded-lg text-xs font-semibold text-white bg-primary-solid hover:opacity-90 disabled:opacity-60';
// REQ-313: Request access is the primary action. The SQL sits under Advanced, with the one instruction line (REQ-300). Advanced opens
// by default only when no destination exists, because then the SQL is the way forward.
export const ADVANCED_LINE = 'Copy the text below and pass it on to your Databricks admin.';

export default function PermissionRequired({ permissions, onStart, onRetry, onClose }) {
  const [status, setStatus] = useState('');
  const [stepsStatus, setStepsStatus] = useState('');
  // REQ-311: Request for Access. The destinations are read once per grant list; the button shows only when one is set.
  const [offer, setOffer] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [formLink, setFormLink] = useState(null);
  // c36: '' before a request, 'sent' when the API took it, 'refused' when the Databricks page must be used.
  const [phase, setPhase] = useState('');
  const [linkShown, setLinkShown] = useState(false);
  const [readNow, setReadNow] = useState(new Set());
  // REQ-406: the check promise is kept, so a click made before the check returns waits for it and never sends blind.
  const checkRef = useRef(null);
  const [requestText, setRequestText] = useState('');
  const [advancedState, setAdvancedState] = useState(null);
  const box = useRef(null);
  const text = copyText(permissions);
  const granted = (permissions || []).filter((p) => (p?.statements || []).length > 0);
  // Copy steps: the folder Share and CLI steps. A note (a reason to rebuild) is plain text, shown once, never copied.
  const steps = copyStepsText(permissions);
  const notes = (permissions || []).flatMap((p) => p?.instructions || []);
  const reasons = (permissions || []).filter((p) => p?.why).map((p) => p.why);
  const asked = statementsOf(permissions);
  const listKey = grantListKey(permissions);
  // The grants stay readable while the access check is still out (ISS-C85-02 REQ-406); an offer to send the request is what folds them.
  const advancedOpen = advancedState ?? (offer === null || !offerShown(offer));
  useEffect(() => {
    setOffer(null);
    setRequestText('');
    setAdvancedState(null);
    setFormLink(null);
    setPhase('');
    setReadNow(new Set());
    checkRef.current = null;
    if (!asked.length) return undefined;
    let live = true;
    const pending = checkAccessRequest(asked).catch(() => ({ offered: false, links: [] }));
    checkRef.current = pending;
    pending.then((got) => { if (live) setOffer({ ...got, links: linksOfRun(got?.links, asked) }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per grant list: the key stands for the statements
  }, [listKey]);
  // REQ-406: the send goes out only when the check offers it. Any other outcome (no destination, a refused scope, an unresolved
  // principal, a failed send) shows the steps for the Databricks Permissions page (c36); the tab opens only when the person clicks it.
  const requestAccess = async () => {
    setRequesting(true);
    setFormLink(null);
    setLinkShown(false);
    let got = {};
    let sent = null;
    try {
      got = (await checkRef.current) || {};
      if (offerShown(got)) sent = await sendAccessRequest(asked);
    } catch {
      sent = null;
    }
    if (sent?.sent) {
      setPhase('sent');
      setRequestText(requestSentText(sent));
    } else {
      const link = requestFormLink(linksOfRun(sent?.links?.length ? sent.links : (got.links || []), asked));
      setFormLink(link && { ...link, reason: sent?.reason || got.reason || '' });
      setRequestText(link ? '' : 'Copy the SQL under Advanced to request this access.');
      setPhase('refused');
    }
    setRequesting(false);
  };
  const openPage = () => {
    const tab = window.open(formLink.url, '_blank');
    if (tab) { try { tab.opener = null; } catch { /* the page keeps its opener link: it still opens */ } } else setLinkShown(true);
  };
  // c36: Try again (footer: every listed object; a row: just that one) only re-checks whether the person can read it now, never sends.
  const recheck = async (links) => {
    const got = await canReadNow(links).catch(() => null);
    const now = (got?.results || []).filter((r) => r.readable).map((r) => r.full_name);
    if (now.length) setRequestText(`You can read ${now.join(', ')} now.`);
    setReadNow((had) => new Set([...had, ...now]));
  };
  const rowTry = (link) => (readNow.has(link.full_name)
    ? <span className="ms-2 text-xs text-success-fg">You can read {link.full_name} now</span>
    : <button data-variant="secondary" type="button" onClick={() => recheck([link])} className="ms-2 text-xs underline text-text-primary">Try again</button>);
  // REQ-230: pressing a Copy button is a choice to keep Advanced open, so the access offer arriving later cannot fold it over the Copied label.
  const copySteps = async () => {
    setAdvancedState(true);
    try {
      await navigator.clipboard.writeText(steps);
      setStepsStatus('Copied');
    } catch {
      setStepsStatus('');
    }
  };
  const copy = async () => {
    setAdvancedState(true);
    try {
      await navigator.clipboard.writeText(text);
      setStatus('Copied');
      return;
    } catch {
      // the Clipboard API is refused here, so select the statements and let the browser copy them
    }
    const range = document.createRange();
    range.selectNodeContents(box.current);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    }
    setStatus(copied ? 'Copied' : 'Select and copy');
  };
  const open = phase === 'refused' && formLink;
  const buttons = (
    <>
      {open && <button type="button" onClick={openPage} className={PRIMARY}>Open the Permissions page</button>}
      {!open && asked.length > 0 && <button type="button" onClick={requestAccess} disabled={requesting} className={phase === 'sent' ? BUTTON : PRIMARY} data-request-access="">{requesting ? <><Loader2 size={14} className="inline me-1 animate-spin" aria-hidden />Requesting</> : 'Request access'}</button>}
      <button type="button" onClick={onRetry || (() => recheck(statementObjects(asked)))} className={phase === 'sent' ? PRIMARY : BUTTON}>Try again</button>
      {onStart && <button data-variant="secondary" type="button" onClick={onStart} className={BUTTON}>Start anyway</button>}
    </>
  );
  return (
    <ModalDialog titleId="permission-required-title" title="Permission Required" onClose={onClose} overlayAttrs={{ 'data-permission-dialog': '' }}
      footer={buttons}>
      {reasons.map((why) => (
        <p key={`why-${why}`} className="text-sm text-text-secondary">{why}</p>
      ))}
      {notes.length > 0 && (
        <div data-permission-notes="" className="space-y-1">
          {notes.map((note) => <p key={note} className="text-sm text-text-primary break-words">{note}</p>)}
        </div>
      )}
      {phase === 'sent' && <CheckAccessNow />}
      {requestText && <p role="status" data-access-request-result="" className="text-sm text-text-primary break-words">{requestText}</p>}
      {open && <RequestSteps name={formLink.full_name} reason={formLink.reason} />}
      {linkShown && formLink && <p data-request-blocked="" className="text-sm text-text-primary">{blockedPageText(formLink.full_name)}</p>}
      {linkShown && formLink && <a data-request-form-link="" href={formLink.url} target="_blank" rel="noopener noreferrer" className="text-sm text-text-primary underline break-all">{formLink.full_name}</a>}
      {otherRequestLinks(offer?.links).length > 0 && (
        <div data-request-links="" className="space-y-1">
          <p className="text-xs text-text-secondary">Also request access on:</p>
          <div data-request-box="" className="max-h-64 overflow-y-auto rounded-md border border-border p-2">
            <ul className="space-y-1">
              {groupRequestLinks(otherRequestLinks(offer.links)).map((group) => (
                <li key={group.parent} data-request-row="">
                  {group.items.length === 1 ? (
                    <><a href={group.items[0].url} target="_blank" rel="noopener noreferrer" className="font-mono text-sm text-text-primary underline break-words">{group.items[0].full_name}</a>{rowTry(group.items[0])}</>
                  ) : (
                    <details>
                      <summary className="cursor-pointer font-mono text-sm text-text-primary">{group.label}</summary>
                      <ul className="ms-4 mt-1 space-y-0.5">
                        {group.items.map((link) => (
                          <li key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer" className="font-mono text-xs text-text-primary underline break-words">{link.full_name}</a>{rowTry(link)}</li>
                        ))}
                      </ul>
                    </details>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      {(text || steps) && (
        <details data-permission-advanced="" open={advancedOpen} onToggle={(e) => { if (e.currentTarget.open !== advancedOpen) setAdvancedState(e.currentTarget.open); }} className="space-y-3">
          <summary className="cursor-pointer text-xs font-semibold text-text-primary">Advanced</summary>
          {text && <p className="text-sm text-text-primary">{ADVANCED_LINE}</p>}
          {granted.length > 0 && (
            <div ref={box} data-permission-box="" className="max-h-56 overflow-y-auto rounded-md bg-bg-subtle p-3 space-y-3">
              {granted.map((p) => (
                <div key={[...p.statements, ...(p.instructions || [])].join('|')} className="space-y-1">
                  <p className="text-xs font-semibold text-text-primary">{grantAsk(p)}</p>
                  <ul data-permission-groups="" className="space-y-1 font-mono text-xs text-text-primary break-all">
                    {groupGrants(p.statements).map((g) => (
                      <li key={g.schema}>{`${g.schema}: ${g.level.join(', ')}`}
                        {g.tables.map((t) => <div key={t.name} className="ms-4">{`${t.name}: ${t.privileges.join(', ')}`}</div>)}
                      </li>
                    ))}
                  </ul>
                  <details open><summary className="cursor-pointer text-xs text-text-secondary">SQL</summary>
                    <pre data-permission-statements="" className="whitespace-pre-wrap break-all font-mono text-xs text-text-primary">{copyText([p])}</pre></details>
                </div>
              ))}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            {text && <button data-variant="secondary" type="button" onClick={copy} className={BUTTON}>{status === 'Copied' ? 'Copied' : 'Copy'}</button>}
            {steps && <button data-variant="secondary" type="button" onClick={copySteps} className={BUTTON}>{stepsStatus === 'Copied' ? 'Copied' : 'Copy steps'}</button>}
          </div>
          {steps && (
            <div data-permission-steps="" className="max-h-56 overflow-y-auto rounded-md bg-bg-subtle p-3">
              <pre className="whitespace-pre-wrap break-all font-mono text-xs text-text-primary">{steps}</pre>
            </div>
          )}
          {status === 'Select and copy' && <p role="status" className="text-xs text-text-secondary">Select and copy: the statements are selected above.</p>}
        </details>
      )}
    </ModalDialog>
  );
}
