import { useMemo, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { displayId } from '../../../../shared/useCaseId.mjs';
import { inspireScoreFromUc, nameOfUseCase, trackingIdOf } from '../../lib/useCaseFields';
import { compareNullsLast } from '../../lib/reviewFigures';
import { docValuesOf } from '../../lib/docgen/docValues';

const COLS = [['id', 'ID'], ['domain', 'Domain'], ['name', 'Use case'], ['score', 'Inspire score'], ['value', 'Value per year']];
const blank = (v) => (v == null || v === '' ? null : v);

/** REQ-610 D: rows of every use case of the run, searched and sorted (empty values last in both directions). */
export function overviewRows(useCases, values, { query = '', sort = null } = {}) {
  const q = query.trim().toLowerCase();
  const rows = (useCases || []).map((uc) => ({ uc, id: displayId(String(uc?.No ?? trackingIdOf(uc) ?? '')), domain: String(uc._domain || ''), name: nameOfUseCase(uc), score: inspireScoreFromUc(uc), value: values?.[trackingIdOf(uc)]?.amount ?? null }))
    .filter((r) => !q || [r.id, r.domain, r.name].some((s) => String(s).toLowerCase().includes(q)));
  if (!sort) return rows;
  const sign = sort.dir === 'asc' ? 1 : -1;
  const cmp = (x, y, s) => (blank(x) == null || blank(y) == null ? compareNullsLast(blank(x), blank(y), s) : s * (typeof x === 'number' ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true })));
  return [...rows].sort((a, b) => cmp(a[sort.key], b[sort.key], sign));
}

export default function OverviewTable({ useCases, valueTotals, openUseCase, onDownload }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(null);
  const values = useMemo(() => docValuesOf({ totals: valueTotals }), [valueTotals]);
  const rows = useMemo(() => overviewRows(useCases, values, { query, sort }), [useCases, values, query, sort]);
  const click = (key) => setSort((cur) => ({ key, dir: cur?.key === key && cur.dir === 'asc' ? 'desc' : 'asc' }));
  return (
    <section aria-label="All use cases" data-overview-table="" className="mb-4 rounded-xl border border-border bg-surface p-4">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <label className="flex min-h-[28px] flex-1 items-center gap-2 rounded-lg border border-border px-2 text-sm">
          <Search size={14} aria-hidden />
          <input type="search" dir="auto" aria-label="Search use cases" placeholder="Search ID, domain or use case" value={query} onChange={(e) => setQuery(e.target.value)} className="min-h-[28px] w-full bg-transparent outline-none" />
        </label>
        <button type="button" onClick={() => onDownload(rows.map((r) => r.uc))} className="inline-flex min-h-[28px] items-center gap-1.5 rounded-lg bg-db-red px-3 text-sm font-semibold text-white">
          <Download size={14} aria-hidden /> Download Excel
        </button>
      </div>
      <div className="max-h-[420px] overflow-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>{COLS.map(([k, l]) => (
              <th key={k} scope="col" aria-sort={sort?.key === k ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className="sticky top-0 bg-surface text-start">
                <button type="button" onClick={() => click(k)} className="min-h-[28px] px-1 font-semibold text-text-secondary">{l}{sort?.key === k ? (sort.dir === 'asc' ? ' ▲' : ' ▼') : ''}</button>
              </th>))}</tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={trackingIdOf(r.uc) || r.id} className="border-t border-border/60">
                <td className="px-1"><button type="button" onClick={() => openUseCase?.(r.uc)} className="min-h-[28px] text-db-red-fg underline">{r.id}</button></td>
                <td className="px-1">{r.domain}</td>
                <td className="px-1">{r.name}</td>
                <td className="px-1 tabular-nums">{r.score == null ? '' : Number(r.score.toFixed(1))}</td>
                <td className="px-1 tabular-nums">{r.value == null ? '' : r.value.toLocaleString('en-US')}</td>
              </tr>))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
