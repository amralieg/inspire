import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Download } from 'lucide-react';
import { displayId } from '../../../../shared/useCaseId.mjs';
import { inspireScoreFromUc, nameOfUseCase, trackingIdOf } from '../../lib/useCaseFields';
import { OVERVIEW_PAGE, rowWindow } from '../../lib/overviewRows';

// REQ-610: the Overview lists every use case in a table with five sortable columns (ID, domain, use case, score, value) and one Excel download of the rows as sorted.
const COLUMNS = [
  { key: 'id', label: 'ID', num: false },
  { key: 'domain', label: 'Domain', num: false },
  { key: 'name', label: 'Use case', num: false },
  { key: 'score', label: 'Score', num: true },
  { key: 'value', label: 'Value', num: true },
];

const domainOf = (uc) => String(uc?._domain || uc?.['Business Domain'] || uc?.business_domain || uc?.domain || '');

export default function OverviewTable({ allUseCases, valueOf, valueText, onExcel }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState({ key: 'id', dir: 'asc' });
  const [limit, setLimit] = useState(OVERVIEW_PAGE);
  const rows = useMemo(() => (allUseCases || []).map((uc) => ({
    // REQ-569: the ID reads AIx-UCx, as in the workbook
    uc, id: displayId(trackingIdOf(uc)), domain: domainOf(uc), name: nameOfUseCase(uc), score: inspireScoreFromUc(uc), value: valueOf ? valueOf(uc) : null,
  })), [allUseCases, valueOf]);
  const sorted = useMemo(() => {
    const col = COLUMNS.find((c) => c.key === sort.key);
    const sign = sort.dir === 'asc' ? 1 : -1;
    return [...rows].sort((a, b) => {
      const x = a[sort.key]; const y = b[sort.key];
      if (x == null && y == null) return 0;
      if (x == null) return 1; // a blank always sorts last, whichever way the column runs
      if (y == null) return -1;
      return sign * (col.num ? x - y : String(x).localeCompare(String(y), undefined, { numeric: true, sensitivity: 'base' }));
    });
  }, [rows, sort]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? sorted.filter((r) => [r.id, r.domain, r.name].some((t) => String(t || '').toLowerCase().includes(q))) : sorted;
  }, [sorted, query]);
  const page = useMemo(() => rowWindow(shown, limit), [shown, limit]);
  const flip = (key) => setSort((s) => (s.key === key ? { key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'score' || key === 'value' ? 'desc' : 'asc' }));
  const fmt = (r, key) => (key === 'score' ? (r.score == null ? '-' : r.score.toFixed(1)) : key === 'value' ? (r.value == null ? '-' : (valueText ? valueText(r.value) : String(r.value))) : r[key] || '-');
  return (
    <section aria-label="Use cases table" data-overview-table="" className="min-w-0">
      <div className="mb-2 flex items-center justify-between gap-3">
        <p className="text-sm text-text-secondary">{shown.length === sorted.length ? `${sorted.length} use cases` : `${shown.length} of ${sorted.length} use cases`}</p>
        <input type="search" data-overview-search="" aria-label="Search use cases" placeholder="Search use cases" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(OVERVIEW_PAGE); }}
          className="min-w-0 flex-1 rounded-lg border border-border bg-bg px-2 py-1.5 text-sm" />
        <button data-variant="secondary" type="button" data-overview-excel="" disabled={!shown.length || !onExcel} onClick={() => onExcel(shown.map((r) => r.uc))}
          className="inline-flex items-center gap-1 rounded-lg border border-border bg-bg px-2 py-1.5 text-caption font-medium text-text-secondary transition-smooth hover:border-border-strong disabled:opacity-50">
          <Download size={14} aria-hidden />Download Excel
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-start text-sm">
          <thead>
            <tr>
              {COLUMNS.map((c) => (
                <th key={c.key} scope="col" aria-sort={sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className="border-b border-border px-2 py-1.5 text-start font-semibold">
                  <button data-variant="secondary" type="button" data-sort={c.key} onClick={() => flip(c.key)} className="inline-flex items-center gap-1">
                    {c.label}{sort.key === c.key && (sort.dir === 'asc' ? <ArrowUp size={12} aria-hidden /> : <ArrowDown size={12} aria-hidden />)}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {page.rows.map((r, i) => (
              <tr key={r.id || i} data-overview-row="" className="border-b border-border">
                {COLUMNS.map((c) => <td key={c.key} className={`px-2 py-1.5 ${c.num ? 'tabular-nums' : ''}`}>{fmt(r, c.key)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        {page.hidden > 0 && (
          <button data-variant="secondary" type="button" data-overview-more="" onClick={() => setLimit((n) => n + OVERVIEW_PAGE)} className="mt-2 rounded-lg border border-border bg-bg px-2 py-1.5 text-caption font-medium text-text-secondary">
            Show {Math.min(OVERVIEW_PAGE, page.hidden)} more ({page.hidden} not shown)
          </button>
        )}
      </div>
    </section>
  );
}
