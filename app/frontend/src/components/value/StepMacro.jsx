import { useEffect, useState } from 'react';
import { Globe, Store } from 'lucide-react';
import { PlainMessage } from '../TechnicalDetails';
import MacroChart from './MacroChart.jsx';
import { SERIES_ROUTE, SOURCES_ROUTE, blockedLine, citationLine, orderSources, seriesQuery, sourceStatus } from '../../lib/macroData.js';

// REQ-507 L5: the Market data pages macro:offer, macro:series and macro:factor. Every fetch goes through the App (get(route, query)); the
// server returns the series and the scaled factor, and this step only shows them and saves the factor with its source into the plan.
const NEXT_AFTER = 'story:draft';
const MARKETPLACE_ROUTE = '/api/inspire/value/marketplace';
const btn = 'rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-text-primary';

const day = (iso) => String(iso || '').slice(0, 10);
const input = 'rounded border border-border px-2 py-1 text-sm';
const FIELDS = [['table', 'Shared table'], ['period_column', 'Period column'], ['value_column', 'Value column'], ['country_column', 'Country column (optional)'], ['country', 'Country code (optional)']];

// An installed listing is read in place: the user names the shared table and its columns; the server checks the names.
export function MarketplaceRead({ listing, onRead }) {
  const [v, setV] = useState({ table: `${listing.catalog}.`, period_column: '', value_column: '', country_column: '', country: '' });
  return (
    <div data-marketplace-read={listing.id} className="flex flex-wrap items-end gap-2 text-sm text-text-secondary">
      {FIELDS.map(([k, label]) => (
        <label key={k}>{label} <input dir="auto" type="text" data-marketplace-field={k} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} className={input} /></label>
      ))}
      <button data-variant="secondary" type="button" className={btn} disabled={!v.table || !v.period_column || !v.value_column} onClick={() => onRead({ source: 'marketplace', ...v })}>Read the shared table</button>
    </div>
  );
}

function MarketplaceListings({ listings, onRead, waiting, setWaiting, post }) {
  const [refused, setRefused] = useState({});
  const request = async (l) => {
    setRefused((r) => ({ ...r, [l.id]: null }));
    const got = await Promise.resolve(post(`${MARKETPLACE_ROUTE}/request`, { listing_id: l.id })).catch(() => null);
    if (got?.sent) setWaiting(l.id);
    else setRefused((r) => ({ ...r, [l.id]: { reason: got?.reason || 'The request could not be sent.', url: got?.url || l.url } }));
  };
  return (
    <ul data-marketplace-listings="" className="space-y-1 text-sm text-text-secondary">
      {listings.map((l) => (
        <li key={l.id} data-marketplace-listing={l.id} className="space-y-1">
          <div className="flex items-center gap-2">
            <span><b className="text-text-primary">{l.name}</b>{l.provider ? ` by ${l.provider}` : ''}</span>
            {l.state === 'installed'
              ? <span>{`Installed as ${l.catalog}`}</span>
              : <button data-variant="secondary" type="button" data-marketplace-request={l.id} className={btn} onClick={() => request(l)}>Request Access</button>}
            {waiting === l.id && <span>Access requested: re-check once it is approved</span>}
          </div>
          {refused[l.id] && <p data-marketplace-refused={l.id} className="text-text-secondary">{refused[l.id].reason} <a className="underline" href={refused[l.id].url} target="_blank" rel="noreferrer">Open the listing page</a></p>}
          {l.state === 'installed' && onRead && <MarketplaceRead listing={l} onRead={onRead} />}
        </li>
      ))}
    </ul>
  );
}

// The Marketplace source: pick an installed share, then one of its tables, then the period and value columns; the server checks the names.
function Sel({ label, value, set, options, ...attr }) {
  return (
    <label className="text-sm text-text-secondary">{label} <select {...attr} value={value} onChange={(e) => set(e.target.value)} className={input}>
      <option value="">pick one</option>{options.map((o) => <option key={o} value={o}>{o}</option>)}</select></label>
  );
}

export function MarketplacePick({ listings, get, warehouseId, onPick }) {
  const [catalog, setCatalog] = useState('');
  const [tables, setTables] = useState([]);
  const [table, setTable] = useState('');
  const [columns, setColumns] = useState([]);
  const [cols, setCols] = useState({ period_column: '', value_column: '' });
  const installed = listings.filter((l) => l.state === 'installed');
  const names = (r, k) => (r?.[k] || []).map((x) => x.name);
  useEffect(() => {
    setTables([]); setTable(''); if (!catalog) return;
    Promise.resolve(get(`/api/catalogs/${encodeURIComponent(catalog)}/schemas`, { warehouse_id: warehouseId }))
      .then((r) => Promise.all(names(r, 'schemas').map((sc) => get(`/api/tables/${encodeURIComponent(catalog)}/${encodeURIComponent(sc)}`, { warehouse_id: warehouseId }).then((t) => names(t, 'tables').map((n) => `${catalog}.${sc}.${n}`)))))
      .then((all) => setTables(all.flat())).catch(() => setTables([]));
  }, [catalog]);
  useEffect(() => {
    setColumns([]); setCols({ period_column: '', value_column: '' }); if (!table) return;
    Promise.resolve(get('/api/inspire/implement/columns', { warehouse_id: warehouseId, table }))
      .then((r) => setColumns((r?.columns || []).map((c) => c.column_name))).catch(() => setColumns([]));
  }, [table]);
  useEffect(() => { onPick(table && cols.period_column && cols.value_column ? { source: 'marketplace', table, ...cols } : null); }, [table, cols]);
  return (
    <div className="flex flex-wrap gap-2">
      {listings.length === 0 && <p data-marketplace-none="" className="w-full text-sm text-text-secondary">No Marketplace listing fits this value factor.</p>}
      <Sel data-marketplace-share="" label="Share" value={catalog} set={setCatalog} options={installed.map((l) => l.catalog)} />
      <Sel data-marketplace-table="" label="Table" value={table} set={setTable} options={tables} />
      <Sel data-marketplace-column="period_column" label="Period column" value={cols.period_column} set={(v) => setCols({ ...cols, period_column: v })} options={columns} />
      <Sel data-marketplace-column="value_column" label="Value column" value={cols.value_column} set={(v) => setCols({ ...cols, value_column: v })} options={columns} />
    </div>
  );
}

// What Inspire loaded: each source with its licence, the series already stored in the Delta table, and the Marketplace listings.
export function PublicDataSources({ sources = [], loaded = [], table, listings = [], onRead, post }) {
  const [waiting, setWaiting] = useState('');
  return (
    <div data-macro-sources="" className="space-y-2">
      <h3 className="text-base font-bold text-text-primary">Public data sources</h3>
      <p className="text-sm text-text-secondary">
        go/inspire reads public series and stores each one in your Delta table{table && <>{' '}<code>{table}</code></>} with its source and licence, so every factor can be checked.
      </p>
      <table className="w-full text-start text-sm">
        <tbody>
          {orderSources(sources).map((s) => {
            const status = sourceStatus(s, loaded);
            return (
              <tr key={s.id} data-macro-source-row={s.id} data-source-status={status} className="align-top">
                <td className="py-1 pe-2"><b className="text-text-primary">{s.name}</b> <span className="text-text-secondary">{s.licence}</span> <span className="text-text-secondary">{status}</span>
                  {status === 'loaded' && (
                    <ul className="text-text-secondary">
                      {loaded.filter((r) => r.source === s.id).map((r) => <li key={`${r.indicator}${r.country}`} data-macro-loaded="">{`${r.indicator} · ${r.country} · ${day(r.fetched_at)}`}</li>)}
                    </ul>
                  )}
                  {s.id === 'marketplace' && (
                    <div className="space-y-1">
                      <p className="text-text-secondary">Marketplace: go/inspire finds listings that fit (for example consumer spending by country), asks your admin for access, then reads the shared table in place.</p>
                      {listings.length > 0 && <MarketplaceListings listings={listings} onRead={onRead} waiting={waiting} setWaiting={setWaiting} post={post} />}
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function StepMacro({ plan, onPlan, get, post, inspireDatabase, warehouseId, page: pageIn, onPage }) {
  const factors = plan?.economic_factors || [];
  // REQ-774: a plan without economic factors still shows the Public data sources card (nothing else on this page applies to it).
  const page = factors.length || pageIn !== 'macro:offer' ? pageIn : 'macro:sources';
  const [targetId, setTargetId] = useState(factors[0]?.id);
  const target = factors.find((f) => f.id === targetId) || factors[0];
  const [sources, setSources] = useState([]);
  const [source, setSource] = useState('');
  const [country, setCountry] = useState('');
  const [indicator, setIndicator] = useState('');
  const [elasticity, setElasticity] = useState(1);
  const [reply, setReply] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState('');
  const [listings, setListings] = useState([]);
  const [waiting, setWaiting] = useState('');
  const [share, setShare] = useState(null);
  const [loaded, setLoaded] = useState([]);
  const [table, setTable] = useState('');
  const [picked, setPick] = useState(null);

  useEffect(() => {
    if ((page !== 'macro:series' && page !== 'macro:sources') || sources.length) return undefined;
    let live = true;
    Promise.resolve(get(SOURCES_ROUTE, { inspire_database: inspireDatabase, warehouse_id: warehouseId }))
      .then((r) => { if (live) { setSources(orderSources(r?.sources || [])); setLoaded(r?.loaded || []); setTable(r?.table || ''); } })
      .catch(() => { if (live) setError('The list of data sources could not be loaded. You can keep your own estimates.'); });
    return () => { live = false; };
  }, [page, get, sources.length]);

  // REQ-594d: Marketplace listings that fit the factor; none when the workspace has none or the call fails.
  useEffect(() => {
    if ((page !== 'macro:series' && page !== 'macro:sources') || !target) return undefined;
    let live = true;
    Promise.resolve(get(MARKETPLACE_ROUTE, { factor: target.id, label: target.label || '' })).then((r) => { if (live) setListings(r?.listings || []); })
      .catch(() => { if (live) setListings([]); });
    return () => { live = false; };
  }, [page, get, target?.id]);

  const ask = async (e, extra = share || { source, indicator, country }) => {
    if (!target) return;
    setBusy(true); setError(''); setSaved('');
    try {
      const r = await post(SERIES_ROUTE, { ...seriesQuery({ ...extra, inspire_database: inspireDatabase, warehouse_id: warehouseId }),
        factor_id: target.id, factor_label: target.label, elasticity: String(e) });
      setReply(r);
      if (!blockedLine(r) && r?.series) onPage('macro:factor');
      else if (page === 'macro:factor') onPage('macro:series');
    } catch (err) { setError(err?.message || 'The series could not be fetched.'); } finally { setBusy(false); }
  };

  const pick = source === 'marketplace' ? picked : { source, indicator, country };
  const keep = <button data-variant="secondary" type="button" className={btn} onClick={() => onPage(NEXT_AFTER)}>Skip</button>;

  const readShare = (fields) => { setShare(fields); setElasticity(1); ask(1, fields); };

  if (page === 'macro:sources') {
    return (
      <div data-wizard-page="macro:sources">
        <PublicDataSources sources={sources} loaded={loaded} table={table} listings={listings} onRead={readShare} post={post} />
        {factors.length > 0 && (
          <div className="mt-2 flex gap-2">
            <button type="button" data-recommended="true" className={`${btn} bg-primary-solid text-primary-fg`} onClick={() => onPage('macro:series')}>Yes, use public data</button>
            <button data-variant="secondary" type="button" className={btn} onClick={() => onPage('macro:offer')}>Back</button>
          </div>
        )}
      </div>
    );
  }

  if (page === 'macro:offer') {
    return (
      <div data-wizard-page="macro:offer" className="space-y-2">
        <h3 className="flex items-center gap-2 text-base font-bold text-text-primary"><Globe data-question-icon="public" aria-hidden="true" className="h-5 w-5 text-primary-solid" />Compare with the wider economy?</h3>
        <p data-what-this-does="public" className="text-sm text-text-secondary"><b>What this does:</b> adds public figures, like national spending, to check these factors.</p>
        <ul className="list-disc ps-5 text-sm text-text-secondary">{factors.map((f) => <li key={f.id}>{f.label}</li>)}</ul>
        <div className="flex gap-2">
          <button type="button" data-macro-choice="public" data-recommended="true" className={`${btn} bg-primary-solid text-primary-fg`} onClick={() => onPage('macro:series')}>Yes, use public data</button>
          <button data-variant="secondary" type="button" className={btn} onClick={() => onPage('macro:sources')}>Where does the data come from?</button>
          {keep}
        </div>
        <h3 className="flex items-center gap-2 text-base font-bold text-text-primary"><Store data-question-icon="marketplace" aria-hidden="true" className="h-5 w-5 text-primary-solid" />Use data your company already shares?</h3>
        <p data-what-this-does="marketplace" className="text-sm text-text-secondary"><b>What this does:</b> looks for approved data sets and reads them in place. Nothing is copied.</p>
        <div className="flex gap-2">
          <button data-variant="secondary" type="button" data-marketplace-yes="" data-macro-choice="shared" className={btn} onClick={() => { setSource('marketplace'); onPage('macro:series'); }}>Yes, find matches</button>
          {keep}
        </div>
      </div>
    );
  }

  if (page === 'macro:series') {
    const blocked = blockedLine(reply);
    return (
      <div data-wizard-page="macro:series" className="space-y-2">
        <h3 className="text-base font-bold text-text-primary">{`Which data should we use${target ? ` for ${target.label}` : ''}?`}</h3>
        <p data-what-this-does="series" className="text-sm text-text-secondary"><b>What this does:</b> picks one data set and shows its yearly figures next to your factor. Nothing is saved until you say so.</p>
        <div className="grid grid-cols-2 gap-2">
          {sources.map((s) => (
            <button key={s.id} type="button" data-macro-source={s.id} aria-pressed={source === s.id} onClick={() => setSource(s.id)}
              className={`rounded-lg border px-3 py-2 text-start text-sm ${source === s.id ? 'border-primary-solid ring-1 ring-primary-solid' : 'border-border'}`}>
              <b className="block text-sm text-text-primary">{s.name}</b>
              <span className="text-text-secondary">{s.licence}</span>
              {s.terms && <span className="block text-text-secondary">{s.terms}</span>}
              {s.id === 'marketplace' && s.configured === false && <span className="block text-text-secondary">An admin has not enabled Marketplace reads on this server.</span>}
            </button>
          ))}
        </div>
        {/* REQ-1554: share, table and column pickers are for the data team; they sit in a closed block unless the person chose Marketplace. */}
        {(listings.length > 0 || source === 'marketplace') && (
          <details data-macro-details="" open={source === 'marketplace'} className="rounded-lg border border-border px-3 py-1 text-sm">
            <summary className="cursor-pointer font-semibold text-text-primary">Details for your data team</summary>
            <div className="mt-1 space-y-2">
              {listings.length > 0 && <MarketplaceListings listings={listings} onRead={readShare} waiting={waiting} setWaiting={setWaiting} post={post} />}
              {source === 'marketplace' && <MarketplacePick listings={listings} get={get} warehouseId={warehouseId} onPick={setPick} />}
            </div>
          </details>
        )}
        {source !== 'marketplace' && <div className="flex gap-2">
          <label className="text-sm text-text-secondary">Country <input dir="auto" type="text" value={country} onChange={(e) => setCountry(e.target.value)} className="rounded border border-border px-2 py-1 text-sm" /></label>
          <label className="text-sm text-text-secondary">Indicator <input dir="auto" type="text" value={indicator} onChange={(e) => setIndicator(e.target.value)} className="rounded border border-border px-2 py-1 text-sm" /></label>
        </div>}
        {blocked && <PlainMessage text={blocked} role="alert" data-macro-blocked="" className="rounded-md border border-error/30 bg-error-bg px-3 py-1.5 text-sm text-error-fg" />}
        {error && <PlainMessage text={error} role="alert" className="rounded-md border border-error/30 bg-error-bg px-3 py-1.5 text-sm text-error-fg" />}
        <div className="flex gap-2">
          <button data-variant="secondary" type="button" className={btn} disabled={busy || !source || (source === 'marketplace' ? !picked : !country || !indicator)} onClick={() => { setShare(null); setElasticity(1); ask(1, pick); }}>Get series</button>
          {keep}
        </div>
      </div>
    );
  }

  if (page === 'macro:factor' && reply?.series) {
    const useIt = () => {
      if (!reply.factor || !target) return;
      onPlan({ ...plan, economic_factors: factors.map((f) => (f.id === target.id ? reply.factor : f)) });
      setSaved(`Saved for ${target.label}`);
      const next = factors.find((f) => f.id !== target.id && !f.source);
      if (next) { setTargetId(next.id); setReply(null); onPage('macro:series'); }
    };
    return (
      <div data-wizard-page="macro:factor" className="space-y-2">
        <h3 className="text-base font-bold text-text-primary">{target?.label}</h3>
        <MacroChart series={reply.series} />
        <p data-macro-citation="" className="text-sm text-text-secondary">{citationLine(reply.series)}</p>
        <div data-elasticity="" className="text-sm text-text-secondary">
          <label>How much should it move your number? <input type="range" min={0} max={3} step={0.1} value={elasticity}
            onChange={(e) => { const v = Number(e.target.value); setElasticity(v); ask(v); }} className="w-full" /></label>
          <span className="tabular-nums">{elasticity}</span>
        </div>
        {saved && <p role="status" className="text-sm text-text-secondary">{saved}</p>}
        <div className="flex gap-2">
          <button data-variant="secondary" type="button" className={btn} disabled={busy || !reply.factor} onClick={useIt}>{`Use this for ${target?.label}`}</button>
          {keep}
        </div>
      </div>
    );
  }
  return null;
}
