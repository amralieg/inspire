import { useEffect, useId, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { PORTFOLIO_GROUPS, portfolioCardAction } from '../lib/reviewFigures';
import { PlainMessage } from './TechnicalDetails';
import SectionHelp from './ui/SectionHelp';

const STATS_OPEN_KEY = 'inspire_start_stats_open';

const GROUP_COLUMNS = { 5: 'sm:grid-cols-5', 6: 'sm:grid-cols-3 lg:grid-cols-6' };
const CARD = 'relative flex h-full w-full min-w-0 flex-col items-start rounded-lg border px-3 py-2 text-start';

export function usePortfolio(apiFetch, inspireDatabase, warehouseId, tick = 0) {
  const [state, setState] = useState({ portfolio: null, error: '' });
  useEffect(() => {
    if (!inspireDatabase || !warehouseId) return undefined;
    let cancelled = false;
    const q = new URLSearchParams({ inspire_database: inspireDatabase, warehouse_id: warehouseId });
    apiFetch(`/api/inspire/portfolio?${q}`)
      .then((data) => { if (!cancelled) setState({ portfolio: data, error: '' }); })
      .catch((err) => { if (!cancelled) setState((prev) => ({ portfolio: prev.portfolio, error: String(err?.message || err) })); });
    return () => { cancelled = true; };
  }, [apiFetch, inspireDatabase, warehouseId, tick]);
  return state;
}

function CardFigure({ card, totals }) {
  return (
    <>
      <span data-card-label="" className="block w-full truncate text-caption text-text-secondary">{card.label}</span>
      <span data-card-value="" className="block text-xl 2xl:text-2xl font-bold tabular-nums tracking-tight text-text-primary">
        {totals ? (Number(totals[card.key]) || 0).toLocaleString('en-US') : <span aria-label="Loading" className="skeleton inline-block h-5 w-10 align-middle" />}
      </span>
    </>
  );
}

// The panel starts collapsed while every total is zero (nothing calculated yet); a saved choice wins.
function useStatsOpen(totals) {
  const [chosen, setChosen] = useState(() => {
    try { const v = localStorage.getItem(STATS_OPEN_KEY); return v === null ? null : v !== '0'; } catch { return null; }
  });
  const allZero = !!totals && Object.values(totals).every((n) => !Number(n));
  const open = chosen ?? !allZero;
  const setOpen = (next) => {
    const v = typeof next === 'function' ? next(open) : next;
    setChosen(v);
    try { localStorage.setItem(STATS_OPEN_KEY, v ? '1' : '0'); } catch { /* storage off: the choice lasts this visit */ }
  };
  return [open, setOpen];
}

export default function PortfolioCards({ portfolio, error, sessions, active = '', onCard }) {
  const totals = portfolio?.totals;
  const [open, setOpen] = useStatsOpen(totals);
  const bodyId = useId();
  return (
    <section aria-label="Across all runs" data-portfolio="" className="overflow-hidden rounded-xl border border-border bg-surface shadow-sm">
      <div className={`flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-2.5 ${open ? 'border-b border-border' : ''}`}>
        <h2 className="text-caption font-semibold uppercase tracking-[0.18em] text-text-secondary">
          <button data-variant="secondary" type="button" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen((v) => !v)}
            className="inline-flex min-h-6 items-center gap-1.5 rounded-md uppercase tracking-[0.18em] hover:text-text-primary">
            <ChevronDown size={14} aria-hidden className={`transition-transform motion-reduce:transition-none ${open ? '' : '-rotate-90'}`} />
            Totals in this go/inspire Database
          </button>
        </h2>
        <SectionHelp title="Totals across all runs" text="Counts every run in this database. Pick a card to open its runs." />
        {error && <PlainMessage text={`go/inspire could not count across the runs: ${error}`} role="alert" className="text-[12px] text-error-fg" />}
        {portfolio?.truncated && <p className="text-caption text-text-secondary">The run list holds 1,000 runs; the totals count every run.</p>}
      </div>
      <div id={bodyId} hidden={!open}>
      {!error && (
        <div className="divide-y divide-border">
          {PORTFOLIO_GROUPS.map((group) => (
            <div key={group.id} role="group" aria-label={group.label} className="px-4 py-3">
              <p className="mb-2 text-caption font-semibold uppercase tracking-[0.18em] text-text-secondary">{group.label}</p>
              <ul className={`grid grid-cols-2 gap-2 ${GROUP_COLUMNS[group.cards.length]}`}>
                {group.cards.map((card) => {
                  const action = portfolioCardAction(card.key, portfolio, sessions);
                  const on = active === card.key;
                  return (
                    <li key={card.key} className="min-w-0">
                      {action.live ? (
                        <button data-variant="secondary"
                          type="button"
                          data-portfolio-card={card.key}
                          aria-label={action.label}
                          aria-pressed={card.opens === 'runs' ? on : undefined}
                          onClick={() => onCard(card.key)}
                          className={`${CARD} transition-smooth ${
                            on ? 'border-border bg-db-red-50' : 'border-border bg-bg hover:border-db-red/40 hover:bg-db-red-50/40'}`}
                        >
                          <CardFigure card={card} totals={totals} />
                          <ChevronRight size={14} aria-hidden data-card-chevron="" className="absolute end-2 top-2 text-text-tertiary" />
                        </button>
                      ) : (
                        <div data-portfolio-card={card.key} data-card-off="" title={action.why || undefined} className={`${CARD} border-border bg-bg`}>
                          <CardFigure card={card} totals={totals} />
                          {action.why && <PlainMessage as="span" text={action.why} data-card-why="" className="sr-only" />}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}
      </div>
    </section>
  );
}
