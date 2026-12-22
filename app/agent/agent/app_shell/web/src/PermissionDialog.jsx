import { useEffect, useRef, useState } from 'react';
import { coarseGrants, copyText as grantText } from '../../../../../frontend/src/lib/permissionBus.js';
import { groupRequestLinks, linksOfRun, offerShown, otherRequestLinks, requestFormLink, requestSentText, requestStepLines } from '../../../../../frontend/src/lib/accessRequestText.js';
import { accessRequestCheck, accessRequestSend } from './api.js';
import { copyText } from './Draft.jsx';
import { ACCESS_CHECKED, AccessActions, diagnoseAccess } from './ui.jsx';

// REQ-310/311/313: the Permission Required dialog of the MVP App, the same content and rules as the Inspire App's dialog. One plain reason,
// Request access as the primary action, and the SQL under Advanced with its one instruction line. Advanced opens by default when no
// destination exists. found: the grants the server reads (omitted: the dialog reads them itself and again after any check).
export const ADVANCED_LINE = 'Copy the SQL below and send it to your Databricks admin.';

export default function PermissionDialog({ found: given, reason = '', title = 'Permission Required', onClose, inline = false }) {
  const [own, setOwn] = useState(null);
  const found = given !== undefined ? given : own;
  const statements = (found?.tables || []).flatMap((t) => t.grants || []);
  const key = statements.join('|');
  // REQ-408: the copy text is the server's schema-level SQL; Grant still runs the exact statements of the found tables.
  const text = found?.sql || grantText([{ statements: coarseGrants(statements) }]);
  const checkRef = useRef(null);
  const [offer, setOffer] = useState(null);
  const [advancedState, setAdvancedState] = useState(null);
  const [requesting, setRequesting] = useState(false);
  const [result, setResult] = useState('');
  const [formLink, setFormLink] = useState(null);
  const [stepsLink, setStepsLink] = useState(null);
  const [asked, setAsked] = useState(false);
  const [copied, setCopied] = useState('');
  // Advanced opens when no destination exists, and when there are no grants to ask about (so Check again stays reachable).
  const advancedOpen = advancedState ?? (offer !== null ? !offerShown(offer) : statements.length === 0);
  useEffect(() => {
    setOffer(null);
    setResult('');
    setFormLink(null);
    setStepsLink(null);
    setAsked(false);
    setAdvancedState(null);
    checkRef.current = null;
    if (!statements.length) return undefined;
    let live = true;
    const pending = accessRequestCheck().catch(() => ({ offered: false, links: [] }));
    checkRef.current = pending;
    pending.then((got) => { if (live) setOffer({ ...got, links: linksOfRun(got?.links, statements) }); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per grant list: the key stands for the statements
  }, [key]);
  // c42b: the API answers first and no tab opens on the click. A sent request says where it went; any other outcome shows the exact
  // Permissions-page steps and a button that opens that page. Try again only re-reads access, it never sends.
  const requestAccess = async () => {
    setRequesting(true);
    setFormLink(null);
    setAsked(true);
    let got = {};
    let sent = null;
    try {
      got = (await checkRef.current) || {};
      if (offerShown(got)) sent = await accessRequestSend();
    } catch {
      sent = null;
    }
    const first = sent?.sent ? null : requestFormLink(linksOfRun(sent?.links?.length ? sent.links : (got.links || []), statements));
    setStepsLink(first);
    setResult(sent?.sent ? requestSentText(sent) : (first ? '' : 'Copy the SQL under Advanced to request this access.'));
    setRequesting(false);
  };
  const openPage = () => {
    const tab = window.open(stepsLink.url, '_blank');
    if (tab) { try { tab.opener = null; } catch { /* the page still opens */ } } else setFormLink(stepsLink);
  };
  const tryAgain = async () => {
    try {
      const found = await diagnoseAccess();
      setOwn(found);
      window.dispatchEvent(new CustomEvent(ACCESS_CHECKED, { detail: found }));
    } catch { /* the dialog stays as it is */ }
  };
  const copy = async () => setCopied((await copyText(text)) ? 'Copied' : 'Select and copy');
  return (
    <div className={inline ? 'perm-dialog-inline' : 'perm-dialog-backdrop'} data-permission-dialog="">
      <section className="card perm-dialog" role={inline ? 'region' : 'dialog'} aria-modal={inline ? undefined : 'true'} aria-labelledby="perm-dialog-title">
        <h2 id="perm-dialog-title">{title}</h2>
        {reason && <p>{reason}</p>}
        <div className="perm-dialog-actions">
          {statements.length > 0 && <button type="button" className="btn btn--sm btn--pri" onClick={requestAccess} disabled={requesting} data-request-access="">{requesting ? 'Requesting' : 'Request access'}</button>}
          {asked && <button type="button" className="btn btn--sm" onClick={tryAgain} data-try-again="">Try again</button>}
          {stepsLink && <button type="button" className="btn btn--sm" onClick={openPage} data-open-permissions="">Open the Permissions page</button>}
          {onClose && <button type="button" className="btn btn--sm" onClick={onClose} data-permission-close="">Close</button>}
        </div>
        {result && <p role="status" data-access-request-result="">{result}</p>}
        {stepsLink && <ol data-request-steps="">{requestStepLines(stepsLink.full_name).map((line) => <li key={line}>{line}</li>)}</ol>}
        {formLink && <a data-request-form-link="" href={formLink.url} target="_blank" rel="noopener noreferrer">{formLink.full_name}</a>}
        {otherRequestLinks(offer?.links).length > 0 && (
          <div data-request-links="">
            <p>Also request access on:</p>
            <div data-request-box="" style={{ maxHeight: '16rem', overflowY: 'auto', border: '1px solid currentColor', borderRadius: 6, padding: 8 }}>
              <ul>
                {groupRequestLinks(otherRequestLinks(offer.links)).map((group) => (
                  <li key={group.parent} data-request-row="" className="mono">
                    {group.items.length === 1 ? (
                      <a href={group.items[0].url} target="_blank" rel="noopener noreferrer">{group.items[0].full_name}</a>
                    ) : (
                      <details>
                        <summary>{group.label}</summary>
                        <ul>{group.items.map((link) => <li key={link.url}><a href={link.url} target="_blank" rel="noopener noreferrer">{link.full_name}</a></li>)}</ul>
                      </details>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}
        <details className="perm-dialog-advanced" data-permission-advanced="" open={advancedOpen} onToggle={(e) => setAdvancedState(e.currentTarget.open)}>
          <summary>Advanced</summary>
          {statements.length > 0 && <p>{ADVANCED_LINE}</p>}
          {statements.length > 0 && <pre className="perm-dialog-block mono" data-permission-statements="">{text}</pre>}
          {statements.length > 0 && (
            <div className="perm-dialog-actions">
              <button type="button" className="btn btn--sm" onClick={copy} data-permission-copy="">{copied === 'Copied' ? 'Copied' : 'Copy'}</button>
            </div>
          )}
          {copied === 'Select and copy' && <p role="status">Select and copy: the statements are selected above.</p>}
          <AccessActions access={given} onFound={setOwn} />
        </details>
      </section>
    </div>
  );
}
