import { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import BusyNote from './BusyNote';

// REQ-612 G3-G5: the person says in words which rows to keep; /describe-focus proposes one filter per table. A ticked filter is written into
// the ONE scope list (scopes), the same list the by-hand search writes. Values that are only a maybe are asked first and never read unconfirmed.
const BUTTON = 'inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap px-3 rounded-lg text-xs font-semibold border border-border bg-surface text-text-primary hover:bg-bg-subtle disabled:opacity-50';
const LINK = 'inline-flex min-h-6 items-center text-xs font-semibold text-db-red-fg underline';
const short = (table) => table.split('.').pop();
const queryOf = (warehouseId, table) => `warehouse_id=${encodeURIComponent(warehouseId || '')}&table=${encodeURIComponent(table)}`;
const rowOf = (f) => ({ column: f.column, op: f.values.length > 1 ? 'in' : '=', values: f.values });
const isLive = (f) => f.on && !f.ask && f.values.length > 0;

// text, status and found live in the parent (focus/setFocus) so the proposals survive a switch of card.
export default function DescribeFocus({ tables, onScopes, apiFetch, warehouseId, onMode, picked = [], onLeaveOut, focus, setFocus }) {
  const { text, status, found } = focus;
  const setText = (v) => setFocus((p) => ({ ...p, text: v }));
  const setStatus = (v) => setFocus((p) => ({ ...p, status: v }));
  const setFound = (f) => setFocus((p) => ({ ...p, found: typeof f === 'function' ? f(p.found) : f }));
  const [counts, setCounts] = useState({});
  const applied = useRef(new Set());
  const asked = useRef(new Set());
  const columnsOf = useRef({});

  const find = async () => {
    setStatus('busy');
    try {
      const got = await apiFetch(`/api/inspire/implement/describe-focus?warehouse_id=${encodeURIComponent(warehouseId || '')}`,
        { method: 'POST', body: JSON.stringify({ description: text.trim(), tables }) });
      const filters = (got.filters || []).map((f) => ({ ...f, on: true, ask: (f.maybe || []).length > 0, picks: [...f.values, ...(f.maybe || [])] }));
      setFound({ filters, tables: got.tables || tables });
      setStatus(filters.length ? 'found' : 'none');
    } catch {
      setStatus('error');
    }
  };
  const change = (i, patch) => setFound((p) => ({ ...p, filters: p.filters.map((f, j) => (j === i ? { ...f, ...patch } : f)) }));

  const live = found.filters.filter(isLive);
  const liveJson = JSON.stringify(live.map((f) => [f.table, rowOf(f)]));
  // Write the live filters into the scope list (all columns of the table are read with the row filter, as the by-hand search does).
  useEffect(() => {
    let cancelled = false;
    const names = [...new Set([...applied.current, ...live.map((f) => f.table)])];
    (async () => {
      for (const t of live.map((f) => f.table)) {
        if (!columnsOf.current[t]) columnsOf.current[t] = (await apiFetch(`/api/inspire/implement/columns?${queryOf(warehouseId, t)}`)).columns.map((c) => c.column_name);
      }
      if (cancelled) return;
      applied.current = new Set(live.map((f) => f.table));
      onScopes((prev) => {
        const next = { ...prev };
        for (const t of names) {
          const rows = live.filter((f) => f.table === t).map(rowOf);
          if (rows.length) next[t] = { columns: columnsOf.current[t], rows }; else delete next[t];
        }
        return next;
      });
    })().catch(() => {});
    return () => { cancelled = true; };
  }, [liveJson]); // eslint-disable-line react-hooks/exhaustive-deps

  // Rows kept: one count per live filter and one total per table, each asked once.
  useEffect(() => {
    const count = (key, table, filters) => {
      if (asked.current.has(key)) return;
      asked.current.add(key);
      apiFetch(`/api/inspire/implement/readiness?${queryOf(warehouseId, table)}`, { method: 'POST', body: JSON.stringify({ table, columns: [], filters, window: {} }) })
        .then((d) => setCounts((p) => ({ ...p, [key]: Number(d.row_count) || 0 })), () => setCounts((p) => ({ ...p, [key]: -1 })));
    };
    live.forEach((f) => { count(`${f.table}|all`, f.table, []); count(`${f.table}|${JSON.stringify(rowOf(f))}`, f.table, [rowOf(f)]); });
  }, [liveJson]); // eslint-disable-line react-hooks/exhaustive-deps

  const seenColumns = new Set();
  const cardOf = (f, i) => {
    const total = counts[`${f.table}|all`];
    const kept = counts[`${f.table}|${JSON.stringify(rowOf(f))}`];
    const known = f.on && kept >= 0 && total > 0 && kept != null;
    const percent = known ? Math.round((100 * kept) / total) : 0;
    const suggestions = seenColumns.has(f.column) ? [] : (f.suggestions || []).filter((v) => !f.values.includes(v)).slice(0, 3);
    seenColumns.add(f.column);
    return (
      <div key={`${f.table}.${f.column}`} data-focus-filter={f.table} className={`rounded-lg border p-3 ${f.on ? 'border-border' : 'border-dashed border-border bg-bg-subtle'}`}>
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-h-6 items-center gap-2">
            <input type="checkbox" checked={f.on} aria-label={`Use the filter on ${f.column} in ${short(f.table)}`} onChange={(e) => change(i, { on: e.target.checked })} />
            <span className="font-mono text-text-primary" title={f.table}>{short(f.table)}</span>
            <span className="text-text-secondary">{f.column} is any of</span>
          </label>
          <span className="ms-auto tabular-nums text-text-secondary">
            {!f.on ? 'Keeps every row' : known ? `Keeps ${kept.toLocaleString()} of ${total.toLocaleString()} rows (${percent}%)` : 'Counting rows'}
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {f.values.map((v) => (
            <span key={v} className="inline-flex items-center gap-1 rounded-full bg-bg-subtle ps-2.5 text-text-primary">
              {v}
              <button data-variant="secondary" type="button" aria-label={`Remove ${v} from ${f.column}`} className="min-h-6 min-w-6" onClick={() => change(i, { values: f.values.filter((x) => x !== v) })}>×</button>
            </span>
          ))}
          {suggestions.map((v) => (
            <button data-variant="secondary" key={v} type="button" aria-label={`Add ${v} to ${f.column} in ${short(f.table)}`} className="min-h-6 rounded-full border border-dashed border-border px-2.5 text-text-secondary"
              onClick={() => change(i, { values: [...f.values, v] })}>{`+ ${v}`}</button>
          ))}
        </div>
        <div role="progressbar" aria-label={`Rows kept in ${short(f.table)}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={f.on ? percent : 100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg-subtle">
          <div className="h-full rounded-full bg-db-red" style={{ width: `${f.on ? percent : 100}%` }} />
        </div>
        {f.why && <p className="mt-1 text-text-secondary">{`Why: ${f.why}`}</p>}
      </div>
    );
  };
  const askOf = (f, i) => (
    <div key={`${f.table}.${f.column}`} role="group" aria-label={`Which ${f.column} values did you mean?`} className="rounded-lg border border-border bg-bg-subtle p-3">
      <p><b className="text-text-primary">{`Which ${f.column} values did you mean?`}</b> <span className="text-text-secondary">{`"${text.trim()}" matches ${f.picks.length} values in ${short(f.table)}. Ticked = go/inspire's pick.`}</span></p>
      <div className="mt-1 flex flex-wrap gap-x-4">
        {[...f.values, ...f.maybe].map((v) => (
          <label key={v} className="flex min-h-6 items-center gap-1.5">
            <input type="checkbox" aria-label={v} checked={f.picks.includes(v)} onChange={(e) => change(i, { picks: e.target.checked ? [...f.picks, v] : f.picks.filter((x) => x !== v) })} />{v}
          </label>
        ))}
      </div>
      <button data-variant="secondary" type="button" className={`${BUTTON} mt-2`} disabled={!f.picks.length} onClick={() => change(i, { ask: false, values: f.picks, maybe: [] })}>Use these values</button>
    </div>
  );

  const matched = new Set(found.filters.map((f) => f.table));
  const on = live.length;
  return (
    <div data-describe-focus className="space-y-3">
      <label htmlFor="describe-focus-text" className="block font-bold text-text-primary">Describe the rows to keep</label>
      <textarea id="describe-focus-text" dir="auto" value={text} onChange={(e) => setText(e.target.value)} rows={2} placeholder="For example: only one brand, in one country"
        className="w-full rounded-lg border border-border bg-surface p-2 text-xs text-text-primary" />
      <div className="flex flex-wrap items-center gap-3">
        <button data-variant="secondary" type="button" className={BUTTON} disabled={!text.trim() || status === 'busy' || !tables.length} onClick={find}><Sparkles size={14} aria-hidden />Find filters</button>
        {status === 'found' && <button data-variant="secondary" type="button" className={BUTTON} onClick={() => onMode('hand')}>Edit by hand</button>}
        <span className="text-text-tertiary">go/inspire reads column names, comments and the top 40 values of each text column. It does not change your data.</span>
      </div>
      {status === 'busy' && <BusyNote text={`Reading the text columns of ${tables.length} table${tables.length === 1 ? '' : 's'}`} />}
      {status === 'error' && <p className="rounded-lg bg-bg-subtle px-3 py-2 text-db-red-fg">go/inspire could not propose filters. Try again, or <button data-variant="secondary" type="button" className={LINK} onClick={() => onMode('hand')}>set filters by hand</button>.</p>}
      {status === 'none' && <p data-focus-none className="rounded-lg bg-bg-subtle px-3 py-2 text-text-secondary">{`go/inspire found no column whose values match "${text.trim()}". Try other words, or `}<button data-variant="secondary" type="button" className={LINK} onClick={() => onMode('hand')}>set filters by hand</button>.</p>}
      {status === 'found' && (
        <div className="space-y-2">
          <p className="rounded-lg border border-border px-3 py-2"><b className="text-text-primary">{`${on} filter${on === 1 ? '' : 's'} on ${new Set(live.map((f) => f.table)).size} of ${found.tables.length} table${found.tables.length === 1 ? '' : 's'}`}</b> <span className="text-text-secondary">Check each one; untick to switch it off.</span></p>
          {found.filters.map((f, i) => (f.ask ? askOf(f, i) : cardOf(f, i)))}
          {found.tables.filter((t) => !matched.has(t)).map((t) => (
            <div key={t} data-focus-nomatch={t} className="flex flex-wrap items-center gap-2 rounded-lg border border-dashed border-border bg-bg-subtle p-3">
              <span className="font-mono text-text-primary" title={t}>{short(t)}</span>
              <span className="text-text-secondary">No column matches your words, so go/inspire keeps every row.</span>
              {picked.includes(t) && <button data-variant="secondary" type="button" className={LINK} onClick={() => onLeaveOut(t)}>Leave this table out</button>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
