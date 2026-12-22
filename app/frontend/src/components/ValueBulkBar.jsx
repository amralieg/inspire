// REQ-441, REQ-512: the toolbar above the rows while one or more are ticked: the same three actions the row carries, for the whole selection.
// REQ-784 (reverses REQ-467): Calculate value for the ticked use cases is back, from the defaults like the card's Calculate; Build MVP and Strategy Docs open their wizard for the ticked use cases (a queue, "1 of N", for the MVP wizard).
export function ValueBulkBar({ shown, selected, onSelectAll, onClear, onGenerate = null, allDocsMade = false, onBuild = null, onCalculate = null, calcBusy = '', onUninstall = null, uninstallCount = 0, runTotal = 0, onSelectRun = null }) {
  if (selected < 1) return null;
  const all = shown > 0 && selected === shown;
  const ghost = 'rounded-md px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10 hover:text-white';
  const action = 'rounded-md border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white hover:bg-white/20';
  const primary = 'rounded-md bg-primary-solid px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-solid-hover';
  return (
    <div role="toolbar" aria-label="Actions for the selected use cases" data-value-bulk-bar="" className="sticky top-0 z-10 mb-2 flex flex-wrap items-center gap-2 rounded-xl bg-black py-2 pe-2 ps-4 text-xs text-white shadow-lg">
      <span className="me-2 font-semibold tabular-nums">{selected} selected</span>
      {onBuild && <button data-variant="secondary" type="button" onClick={onBuild} className={primary}>Build MVP for {selected}</button>}
      {onCalculate && <button data-variant="secondary" type="button" onClick={onCalculate} disabled={Boolean(calcBusy)} title={calcBusy || undefined} className={`${action} disabled:cursor-not-allowed disabled:opacity-50`}>{calcBusy || `Calculate value for ${selected}`}</button>}
      {onGenerate && <button data-variant="secondary" type="button" onClick={onGenerate} className={action}>{allDocsMade ? 'Update Strategy Docs' : 'Strategy Docs'} for {selected}</button>}
      {onUninstall && uninstallCount > 0 && <button data-variant="secondary" type="button" onClick={onUninstall} className={action}>Uninstall {uninstallCount} Apps</button>}
      <span className="ms-auto flex items-center gap-1">
        {onSelectRun && runTotal > shown && <button data-variant="secondary" type="button" data-bulk-select-run onClick={onSelectRun} className={ghost}>Select all {runTotal} in this run</button>}
        {!all && <button data-variant="secondary" type="button" onClick={() => onSelectAll(true)} className={ghost}>Select all</button>}
        <button data-variant="secondary" type="button" onClick={onClear} className={ghost}>Clear</button>
      </span>
    </div>
  );
}
