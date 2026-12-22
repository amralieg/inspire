// REQ-593 W5/W6: the one grid of the Data steps. Catalogs as Catalog | Access (find-for-me, `deep` off) or Object | Access with every catalog opening
// to its schemas and every schema to its tables (choose, `deep` on). Children are read when a row opens. A row the person cannot read shows
// Request Access, which files one request for that object through lib/accessRequest.js.
// REQ-606: with `onChange` (the choose grid) a tick is tri-state: a parent shows checked when it or an ancestor is picked and indeterminate when only
// some of what it holds is; `picked` stores the highest fully-ticked ancestor, so ticking every schema of a catalog stores the catalog.
import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, KeyRound, Loader2 } from 'lucide-react';
import CheckAccessNow from '../CheckAccessNow';
import { canReadNow, requestAccessFor } from '../../lib/accessRequest';
import { rowReadable, STILL_NO_ACCESS } from '../../lib/accessRequestText';
import { raisePermissions } from '../../lib/permissionBus';
import { devWarningText, looksDev } from '../../lib/devNames';
import { plural } from '../../lib/plural';
import { PlainMessage } from '../TechnicalDetails';
import UcIcon from '../UcIcon';

const GRANT = { CATALOG: 'USE CATALOG', SCHEMA: 'USE SCHEMA', TABLE: 'SELECT' };
const CHILD = { CATALOG: 'SCHEMA', SCHEMA: 'TABLE' };
const ROW_TINT = { ok: 'bg-success-bg', unknown: '', app: 'bg-warning-bg', person: 'bg-error-bg' }; // REQ-825/826
const FLAGS = 'include_unreadable=1';

// Accessible = the App's own identity can read it (REQ-418: discovery and the build read as the App), among what the person sees (REQ-521).
// Unprobed (null) falls back to what the person reads. `need` says who must be given access.
export function rowOf(type, fullName, label, raw) {
  const person = raw.readable !== false && raw.request !== 'person'; // request:'person' = the listing's own read probe refused it
  const appRead = raw.inspire_readable;
  const app = person ? appRead : false; // C87-593A-REFUSAL: a row the person cannot read is never Accessible or tickable, whatever the App can read; it is marked, not hidden
  const settled = raw.schemas_decide ? 'partly' : ''; // REQ-803: the App holds USE CATALOG only, so the schemas below decide; the row never spins
  const unknown = app === null && person && type === 'CATALOG' && !settled; // C36-W11-03: not probed yet is not Accessible
  const accessible = app === true || (app == null && person && !unknown);
  const state = accessible ? 'ok' : unknown ? 'unknown' : person ? 'app' : 'person'; // REQ-825: green both read, red the person cannot, amber only the App cannot
  return { type, fullName, label, accessible, unknown, settled, state, need: person ? ['inspire'] : appRead === true ? ['person'] : ['person', 'inspire'], owner: typeof raw.owner === 'string' ? raw.owner : '' };
}

export default function CatalogGrid({ apiFetch, warehouseId, deep = false, picked = [], onPick, onChange, onLoaded, head = 'Catalog', cache }) {
  const [rows, setRows] = useState(null);
  const [secs, setSecs] = useState(0);
  const own = useRef({});
  const mem = cache || own; // one catalog read per wizard: a second read can answer differently and flip a row's access
  const [error, setError] = useState('');
  const [kids, setKids] = useState({});
  const [open, setOpen] = useState({});
  const [sent, setSent] = useState({});
  const [again, setAgain] = useState({});
  const [showLocked, setShowLocked] = useState(false);
  const [waited, setWaited] = useState(false);
  const wh = encodeURIComponent(warehouseId || '');

  useEffect(() => {
    let live = true;
    const read = mem.current[wh] || apiFetch(`/api/catalogs?warehouse_id=${wh}&${FLAGS}`);
    mem.current[wh] = read;
    read
      .then((d) => { if (live) { const list = (d.catalogs || []).filter((c) => c.name).map((c) => rowOf('CATALOG', c.name, c.name, c)); setRows(list); onLoaded?.(list); } })
      .catch((e) => { delete mem.current[wh]; if (live) { setRows([]); setError(e.message || 'The catalogs could not be listed.'); } });
    return () => { live = false; };
  }, [apiFetch, wh, onLoaded, mem]);
  useEffect(() => {
    if (rows !== null) return undefined;
    const id = setInterval(() => setSecs((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [rows]);

  // C68-DATA-ACCESS-ALL: a listing that came back without the App's probe (inspire_readable null: hundreds of catalogs read past the grant wait)
  // asks the same read check as Try again, 20 catalogs a call, 3 calls at a time. A readable answer turns the row Accessible; a failed call leaves it unknown.
  const [probed, setProbed] = useState(false);
  useEffect(() => {
    if (!rows) return undefined;
    const todo = rows.filter((r) => r.unknown).map((r) => ({ type: r.type, full_name: r.fullName }));
    if (!todo.length) { setProbed(true); return undefined; }
    let live = true;
    const chunks = Array.from({ length: Math.ceil(todo.length / 20) }, (_, i) => todo.slice(i * 20, i * 20 + 20));
    const one = async (objects) => {
      let timer;
      const body = await Promise.race([canReadNow(objects).catch(() => null), new Promise((r) => { timer = setTimeout(() => r(null), 15000); })]);
      clearTimeout(timer);
      const ok = new Set((Array.isArray(body?.results) ? body.results : []).filter((x) => x.readable === true).map((x) => x.full_name));
      if (live && ok.size) setRows((rs) => rs.map((r) => (ok.has(r.fullName) ? { ...r, accessible: true, unknown: false } : r)));
    };
    const lane = async () => { while (live && chunks.length) await one(chunks.shift()); };
    Promise.all([lane(), lane(), lane()]).then(() => { if (live) setProbed(true); });
    return () => { live = false; };
  }, [rows === null]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { // REQ-803: a probe that has not answered 8 s after the read check ended settles the row with a plain Try again
    if (!probed || !rows || !rows.some((r) => r.unknown)) return undefined;
    const id = setTimeout(() => setWaited(true), 8000);
    return () => clearTimeout(id);
  }, [rows, probed]);

  const toggle = useCallback((row) => {
    const next = !open[row.fullName];
    setOpen((o) => ({ ...o, [row.fullName]: next }));
    if (!next || kids[row.fullName]) return;
    const [c, s] = row.fullName.split('.');
    const path = row.type === 'CATALOG' ? `/api/catalogs/${encodeURIComponent(c)}/schemas` : `/api/tables/${encodeURIComponent(c)}/${encodeURIComponent(s)}`;
    apiFetch(`${path}?warehouse_id=${wh}&${FLAGS}`)
      .then((d) => setKids((k) => ({ ...k, [row.fullName]: (row.type === 'CATALOG' ? d.schemas : d.tables || []).map((x) => rowOf(CHILD[row.type], x.full_name, x.name, x)) })))
      .catch((e) => setKids((k) => ({ ...k, [row.fullName]: { error: e.message || 'Could not read this.' } })));
  }, [apiFetch, wh, open, kids]);

  const request = async (row) => {
    setSent((s) => ({ ...s, [row.fullName]: 'Sending' }));
    try {
      const body = await requestAccessFor([{ type: row.type, full_name: row.fullName, need: row.need }]);
      const ok = Boolean(body?.sent ?? body?.results?.some((r) => r.sent)); // one leg reaching the owner is a sent request; a refused leg still raises its grant below
      setSent((s) => ({ ...s, [row.fullName]: ok ? 'Request sent' : String(body?.error || body?.results?.[0]?.reason || 'Not sent') }));
      // RC11K5-K04-01: a request that did not go opens the Permission Required dialog with the grant to copy, as every other request path does.
      const statements = (body?.results || []).filter((r) => !r.sent).flatMap((r) => r.statements || []);
      if (statements.length) raisePermissions([{ statements, why: `${row.fullName} is not readable yet` }], {}, { explicit: true });
    } catch (e) {
      setSent((s) => ({ ...s, [row.fullName]: e?.message || String(e) }));
    }
  };

  // REQ-799: Try again only re-checks the read (never sends); a readable row turns Accessible in place, without re-reading the catalog list.
  const tryAgain = async (row) => {
    setAgain((a) => ({ ...a, [row.fullName]: 'Checking' }));
    const body = await canReadNow([{ type: row.type, full_name: row.fullName }]).catch(() => null);
    const ok = rowReadable(body, row.fullName);
    const fix = (r) => (r.fullName === row.fullName ? { ...r, accessible: true } : r);
    if (ok) { setRows((rs) => rs.map(fix)); setKids((k) => Object.fromEntries(Object.entries(k).map(([n, v]) => [n, Array.isArray(v) ? v.map(fix) : v]))); setSent(({ [row.fullName]: _, ...s }) => s); }
    setAgain((a) => ({ ...a, [row.fullName]: ok ? '' : STILL_NO_ACCESS }));
  };

  // REQ-803: a catalog row still unknown settles from what is known: an accessible schema makes it partly accessible, none makes it no access, a wait makes it a plain retry.
  const settle = (r) => {
    if (!r.unknown) return r;
    const sub = kids[r.fullName];
    if (Array.isArray(sub) && sub.length) return sub.some((k) => k.accessible) ? { ...r, unknown: false, settled: 'partly' } : { ...r, unknown: false, ...rowOf('CATALOG', r.fullName, r.label, { inspire_readable: false }) };
    return waited ? { ...r, unknown: false, settled: 'retry' } : r;
  };
  const parentOf = (n) => n.slice(0, Math.max(0, n.lastIndexOf('.')));
  const covered = (n) => picked.some((p) => p === n || n.startsWith(`${p}.`));
  const change = (name) => {
    let next;
    if (covered(name)) { // untick: the ticked ancestor gives way to its other children
      const top = picked.find((p) => name.startsWith(`${p}.`)) || name;
      next = picked.filter((p) => p !== top);
      for (let at = top; at !== name;) {
        const via = name.split('.').slice(0, at.split('.').length + 1).join('.');
        next.push(...(Array.isArray(kids[at]) ? kids[at] : []).filter((k) => k.accessible && k.fullName !== via).map((k) => k.fullName));
        at = via;
      }
    } else { // tick: a parent whose every child is now ticked takes their place
      next = [...picked.filter((p) => !p.startsWith(`${name}.`)), name];
      for (let up = parentOf(name); up && Array.isArray(kids[up]) && kids[up].every((k) => k.accessible && next.includes(k.fullName)); up = parentOf(up)) {
        next = [...next.filter((p) => !p.startsWith(`${up}.`)), up];
      }
    }
    onChange(next);
  };

  const line = (raw, depth) => {
    const row = settle(raw);
    const canOpen = deep && CHILD[row.type];
    const sub = kids[row.fullName];
    const note = sent[row.fullName];
    const tryBtn = note && note !== 'Sending' && (
      <button data-variant="secondary" type="button" disabled={again[row.fullName] === 'Checking'} onClick={() => tryAgain(row)} className="glow-focus ms-1 inline-block min-h-6 rounded-md border border-border px-2 align-middle text-xs font-semibold text-text-primary hover:border-border-strong">Try again</button>
    );
    const still = again[row.fullName] && again[row.fullName] !== 'Checking' && <span className="block whitespace-normal text-xs text-text-secondary">{again[row.fullName]}</span>;
    return [
      <tr key={row.fullName} data-grid-row={row.fullName} data-grid-state={row.state} className={`border-t border-border ${ROW_TINT[row.state]}`}>
        <td className="py-2 pe-2" style={{ paddingInlineStart: `${depth * 1.5 + 0.5}rem` }}>
          <span className="flex min-w-0 items-center gap-2">
            {canOpen ? (
              <button data-variant="secondary" type="button" aria-expanded={Boolean(open[row.fullName])} aria-label={`${open[row.fullName] ? 'Collapse' : 'Expand'} ${row.fullName}`} onClick={() => toggle(row)} className="glow-focus flex size-6 shrink-0 items-center justify-center rounded">
                {open[row.fullName] ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
              </button>
            ) : <span className="w-6 shrink-0" />}
            {(onPick || onChange) && !row.accessible && <span className="w-6 shrink-0" />}
            {row.accessible && (onPick || onChange) && (
              <label className="flex size-6 shrink-0 cursor-pointer items-center justify-center">
                <input type="checkbox" aria-label={row.type === 'CATALOG' ? row.label : row.fullName} checked={onChange ? covered(row.fullName) : picked.includes(row.fullName)}
                  ref={(el) => { if (el && onChange) el.indeterminate = !covered(row.fullName) && picked.some((p) => p.startsWith(`${row.fullName}.`)); }}
                  onChange={() => (onChange ? change(row.fullName) : onPick(row.fullName))} />
              </label>
            )}
            <UcIcon kind={row.type} className="shrink-0 text-db-red-fg" />
            <span data-grid-name="" title={row.label} onClick={canOpen ? () => toggle(row) : undefined} className={`min-w-0 truncate text-sm text-text-primary${canOpen ? ' cursor-pointer' : ''}`}>{row.label}</span>
            {deep && row.type !== 'TABLE' && looksDev(row.label) && <span data-wiz-dev-warning="" title={devWarningText(row.type.toLowerCase(), row.label)} className="shrink-0 rounded-full border border-warning/35 bg-warning-bg px-2 text-xs font-semibold text-warning-fg">Dev</span>}
          </span>
        </td>
        <td className="py-2 pe-2 text-sm">
          {row.accessible ? (
            <span data-grid-status="" className="inline-flex items-center gap-1 text-success-fg"><CheckCircle2 size={14} aria-hidden /> Accessible</span>
          ) : row.settled ? (
            <span data-grid-status="" className="whitespace-nowrap text-xs text-text-secondary">{row.settled === 'partly' ? 'Partly accessible · open it to pick' : <>Could not check access <button data-variant="secondary" type="button" disabled={again[row.fullName] === 'Checking'} onClick={() => tryAgain(row)} className="glow-focus inline-block min-h-6 rounded-md border border-border px-2 align-middle text-xs font-semibold text-text-primary hover:border-border-strong">Try again</button>{still}</>}</span>
          ) : row.unknown ? (
            <span data-grid-status="" className="whitespace-nowrap text-xs text-text-secondary"><Loader2 size={14} aria-hidden className="me-1 inline motion-safe:animate-spin" />Checking access{' '}<button data-variant="secondary" type="button" disabled={again[row.fullName] === 'Checking'} onClick={() => tryAgain(row)} className="glow-focus inline-block min-h-6 rounded-md border border-border px-2 align-middle text-xs font-semibold text-text-primary hover:border-border-strong">Try again</button>{still}</span>
          ) : note === 'Request sent' ? (
            <><span role="status" className="inline-flex items-center gap-1 text-success-fg"><CheckCircle2 size={14} aria-hidden /> Request sent</span>{tryBtn}{still}</>
          ) : (
            <span data-grid-status="" title={row.state === 'app' ? 'Runs read your data as go/inspire, so go/inspire needs read access too.' : `Missing ${GRANT[row.type]}; ${row.owner || 'your data owner'} gives it.`} className="whitespace-nowrap text-xs text-text-secondary">
              {row.state === 'app' ? 'go/inspire cannot read this yet' : 'No access'} ·{' '}
              {row.type === 'TABLE' && row.state === 'person' && <span data-grid-ask="" className="block whitespace-normal break-words">Ask {row.owner || 'your data owner'} for {GRANT.TABLE}.</span>}
              <button data-variant="secondary" type="button" aria-label={row.state === 'app' ? 'Let go/inspire read' : 'Request Access'} disabled={note === 'Sending'} onClick={() => request(row)} className="glow-focus inline-block min-h-6 rounded-md border border-border px-2 align-middle text-xs font-semibold text-text-primary hover:border-border-strong">
                <KeyRound size={14} aria-hidden className="me-1 inline" />{row.state === 'app' ? 'Let go/inspire read' : 'Request'}
              </button>
              {tryBtn}
              {note && note !== 'Sending' && <PlainMessage as="span" role="alert" securable="row" text={note} className="block whitespace-normal break-words text-xs text-error-fg" />}
              {still}
            </span>
          )}
        </td>
      </tr>,
      ...(open[row.fullName] ? (!sub ? [<tr key={`${row.fullName}#`}><td colSpan={2} className="py-1 text-xs text-text-secondary" style={{ paddingInlineStart: `${(depth + 1) * 1.5 + 0.5}rem` }}><Loader2 size={14} className="me-1 inline animate-spin" aria-hidden />Loading</td></tr>]
        : sub.error ? [<tr key={`${row.fullName}#`}><td colSpan={2} className="py-1 text-xs" style={{ paddingInlineStart: `${(depth + 1) * 1.5 + 0.5}rem` }}><PlainMessage text={sub.error} role="alert" className="text-error-fg" /></td></tr>]
        : sub.flatMap((r) => line(r, depth + 1))) : []),
    ];
  };

  if (rows === null) {
    return (
      <div role="status" className="w-full min-w-0">
        <p className="text-sm text-text-secondary"><Loader2 size={14} className="me-1 inline animate-spin" aria-hidden />Loading your catalogs{secs > 0 ? `: ${secs} s` : ''}</p>
        {[0, 1, 2, 3].map((i) => <div key={i} data-grid-skeleton="" className="mt-2 h-5 animate-pulse rounded bg-bg-subtle" />)}
      </div>
    );
  }
  const view = rows.map(settle);
  const locked = view.filter((r) => !r.accessible && !r.unknown && !r.settled); // the ones that cannot be ticked go last, behind one row; a catalog the person reads whose App probe has not answered stays listed (Checking access)
  return (
    <div className="w-full min-w-0">
      {error && <PlainMessage text={error} role="alert" className="text-sm text-error-fg" />}
      {!error && rows.length === 0 && <p className="text-sm text-text-secondary">No catalogs found.</p>}
      {(onPick || onChange) && showLocked && <p data-grid-locked-note="" className="mb-2 text-xs text-text-secondary">Rows marked Request Access cannot be ticked until you have access.</p>}
      {Object.values(sent).includes('Request sent') && <div className="mb-2"><CheckAccessNow /></div>}
      {rows.length > 0 && (
        <table data-catalog-grid="" className="w-full table-fixed border-collapse text-start">
          <thead><tr className="text-xs text-text-secondary"><th scope="col" className="py-1 text-start font-semibold">{head}</th><th scope="col" className="w-44 py-1 text-start font-semibold">Access</th></tr></thead>
          <tbody>
            {view.filter((r) => r.accessible || r.unknown || r.settled).flatMap((r) => line(r, 0))}
            {locked.length > 0 && (
              <tr className="border-t border-border"><td colSpan={2} className="py-1">
                <button data-variant="secondary" type="button" data-grid-locked-toggle="" aria-expanded={showLocked} onClick={() => setShowLocked((v) => !v)} className="glow-focus inline-flex min-h-6 items-center gap-1 rounded text-sm font-semibold text-primary hover:underline">
                  {showLocked ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}Show {plural(locked.length, 'catalog')} you cannot read
                </button>
              </td></tr>
            )}
            {showLocked && locked.flatMap((r) => line(r, 0))}
          </tbody>
        </table>
      )}
    </div>
  );
}
