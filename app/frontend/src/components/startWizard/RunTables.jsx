// REQ-593 P2/P3: one searchable, sortable table of tables, used for the tables left out and inside each run.
// rows: [{ name, comment }]; actions(row) draws the last cell. `label` names the search box.
import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, Search } from 'lucide-react';
import UcIcon from '../UcIcon';

const COLUMNS = [['Table', (r) => r.name], ['Description', (r) => r.comment || '']];

export default function RunTables({ rows, label, rowAttr, actions }) {
  const columns = rows.some((r) => r.comment) ? COLUMNS : COLUMNS.slice(0, 1); // docs#16: no Description column when every row is empty
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ col: -1, dir: 1 });
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    const get = sort.col < 0 ? () => '' : columns[sort.col][1];
    return rows.filter((r) => !q || `${r.name} ${r.comment || ''}`.toLowerCase().includes(q))
      .sort((a, b) => sort.dir * get(a).localeCompare(get(b)) || (sort.col < 0 ? 0 : a.name.localeCompare(b.name)));
  }, [rows, query, sort]);
  const click = (col) => setSort((s) => ({ col, dir: s.col === col ? -s.dir : 1 }));
  return (
    <div className="space-y-2">
      <label className="relative block">
        <Search size={14} aria-hidden className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-text-tertiary" />
        <input type="search" dir="auto" role="searchbox" aria-label={label} placeholder="Search tables" value={query} onChange={(e) => setQuery(e.target.value)}
          className="w-full rounded-lg border border-border bg-surface py-1.5 ps-9 pe-3 text-sm text-text-primary glow-focus" />
      </label>
      <div className="max-h-72 overflow-auto rounded-lg border border-border">
        <table className="w-full text-start text-sm">
          <thead className="sticky top-0 bg-bg-subtle text-xs text-text-secondary">
            <tr>
              {columns.map(([name], i) => (
                <th key={name} scope="col" aria-sort={sort.col === i ? (sort.dir > 0 ? 'ascending' : 'descending') : 'none'} className="px-3 py-1.5 text-start font-semibold">
                  <button data-variant="secondary" type="button" aria-label={`Sort by ${name}`} onClick={() => click(i)} className="inline-flex min-h-6 items-center gap-1">
                    {name}{sort.col !== i ? <ArrowUpDown size={14} aria-hidden /> : sort.dir > 0 ? <ArrowUp size={14} aria-hidden /> : <ArrowDown size={14} aria-hidden />}
                  </button>
                </th>
              ))}
              <th scope="col" className="px-3 py-1.5 text-start font-semibold">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {shown.map((r) => (
              <tr key={r.name} {...{ [rowAttr]: r.name }}>
                <td className="px-3 py-1.5 text-text-primary"><span className="inline-flex items-center gap-1.5"><UcIcon kind="table" size={14} />{r.name}</span></td>
                {columns.length > 1 && <td className="px-3 py-1.5 text-text-secondary">{r.comment}</td>}
                <td className="px-3 py-1.5"><div className="flex flex-wrap items-center gap-2">{actions(r)}</div></td>
              </tr>
            ))}
            {!shown.length && <tr><td colSpan={columns.length + 1} className="px-3 py-2 text-text-secondary">No tables.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
