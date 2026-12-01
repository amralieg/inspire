// REQ-593 W5/W6: the one grid of the Data steps. Catalogs as Catalog | Access (find-for-me, `deep` off) or Object | Access with every catalog opening
// to its schemas and every schema to its tables (choose, `deep` on). Children are read when a row opens. A row the person cannot read shows
// Request Access, which files one request for that object through lib/accessRequest.js.
import { useCallback, useEffect, useRef, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, Database, FolderTree, KeyRound, Loader2, Table2 } from 'lucide-react';
import { requestAccessFor } from '../../lib/accessRequest';
import { PlainMessage } from '../TechnicalDetails';

const ICON = { CATALOG: Database, SCHEMA: FolderTree, TABLE: Table2 };
const GRANT = { CATALOG: 'USE CATALOG', SCHEMA: 'USE SCHEMA', TABLE: 'SELECT' };
const CHILD = { CATALOG: 'SCHEMA', SCHEMA: 'TABLE' };
const FLAGS = 'include_unreadable=1';

// Accessible = the App's own identity can read it (REQ-418: discovery and the build read as the App), among what the person sees (REQ-521).
// Unprobed (null) falls back to what the person reads. `need` says who must be given access.
function rowOf(type, fullName, label, raw) {
  const person = raw.readable !== false && raw.request !== 'person'; // request:'person' = the listing's own read probe refused it
  const app = raw.inspire_readable;
  const accessible = app === true || (app == null && person);
  return { type, fullName, label, accessible, need: person || app === true ? ['inspire'] : ['person', 'inspire'], owner: typeof raw.owner === 'string' ? raw.owner : '' };
}

export default function CatalogGrid({ apiFetch, warehouseId, deep = false, picked = [], onPick, onLoaded, head = 'Catalog', cache }) {
  const [rows, setRows] = useState(null);
  const [secs, setSecs] = useState(0);
  const own = useRef({});
  const mem = cache || own; // one catalog read per wizard: a second read can answer differently and flip a row's access
  const [error, setError] = useState('');
  const [kids, setKids] = useState({});
  const [open, setOpen] = useState({});
  const [sent, setSent] = useState({});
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
      const ok = Array.isArray(body?.results) && body.results.every((r) => r.sent);
      setSent((s) => ({ ...s, [row.fullName]: ok ? 'Request sent' : String(body?.error || body?.results?.[0]?.reason || 'Not sent') }));
    } catch (e) {
      setSent((s) => ({ ...s, [row.fullName]: e?.message || String(e) }));
    }
  };

  const line = (row, depth) => {
    const Icon = ICON[row.type];
    const canOpen = deep && CHILD[row.type];
    const sub = kids[row.fullName];
    const note = sent[row.fullName];
    return [
      <tr key={row.fullName} data-grid-row={row.fullName} className="border-t border-border">
        <td className="py-2 pe-2" style={{ paddingInlineStart: `${depth * 1.5 + 0.5}rem` }}>
          <span className="flex min-w-0 items-center gap-2">
            {canOpen ? (
              <button type="button" aria-expanded={Boolean(open[row.fullName])} aria-label={`${open[row.fullName] ? 'Collapse' : 'Expand'} ${row.fullName}`} onClick={() => toggle(row)} className="glow-focus shrink-0 rounded">
                {open[row.fullName] ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
              </button>
            ) : <span className="w-3.5 shrink-0" />}
            {onPick && !row.accessible && <span className="w-[13px] shrink-0" />}
            {row.accessible && onPick && <input type="checkbox" aria-label={row.type === 'CATALOG' ? row.label : row.fullName} className="shrink-0" checked={picked.includes(row.fullName)} onChange={() => onPick(row.fullName)} />}
            <Icon size={16} aria-hidden className="shrink-0 text-db-red-fg" />
            <span data-grid-name="" title={row.label} onClick={canOpen ? () => toggle(row) : undefined} className={`min-w-0 truncate text-sm text-text-primary${canOpen ? ' cursor-pointer' : ''}`}>{row.label}</span>
          </span>
        </td>
        <td className="py-2 pe-2 text-sm">
          {row.accessible ? (
            <span className="inline-flex items-center gap-1 text-success-fg"><CheckCircle2 size={14} aria-hidden /> Accessible</span>
          ) : note === 'Request sent' ? (
            <span role="status" className="inline-flex items-center gap-1 text-success-fg"><CheckCircle2 size={14} aria-hidden /> Request sent</span>
          ) : (
            <span className="inline-flex items-center gap-2">
              <button type="button" disabled={note === 'Sending'} onClick={() => request(row)} className="glow-focus inline-flex items-center gap-1 rounded-md border border-border px-2 py-0.5 text-xs font-semibold hover:border-border-strong">
                <KeyRound size={14} aria-hidden /> Request Access
              </button>
              <span data-grid-missing="" className="text-xs text-text-secondary">Missing {GRANT[row.type]}; {row.owner || 'your data owner'} gives it.</span>
              {note && note !== 'Sending' && <PlainMessage as="span" role="alert" text={note} className="text-xs text-error-fg" />}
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
  const ordered = [...rows.filter((r) => r.accessible), ...rows.filter((r) => !r.accessible)]; // the ones that cannot be ticked go last
  return (
    <div className="w-full min-w-0">
      {error && <PlainMessage text={error} role="alert" className="text-sm text-error-fg" />}
      {!error && rows.length === 0 && <p className="text-sm text-text-secondary">No catalogs found.</p>}
      {onPick && ordered.some((r) => !r.accessible) && <p data-grid-locked-note="" className="mb-2 text-xs text-text-secondary">Rows marked Request Access cannot be ticked until you have access.</p>}
      {rows.length > 0 && (
        <table data-catalog-grid="" className="w-full table-fixed border-collapse text-start">
          <thead><tr className="text-xs text-text-secondary"><th scope="col" className="py-1 text-start font-semibold">{head}</th><th scope="col" className="w-44 py-1 text-start font-semibold">Access</th></tr></thead>
          <tbody>{ordered.flatMap((r) => line(r, 0))}</tbody>
        </table>
      )}
    </div>
  );
}
