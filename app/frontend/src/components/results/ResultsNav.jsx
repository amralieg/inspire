import { Briefcase, Layers, BarChart3 } from 'lucide-react';
import { RESULTS_VIEWS } from '../../lib/resultsView';
import Tabs, { tabPanel } from '../ui/Tabs';

const NAV_ID = 'results';
/** Props for the panel under the Results tabs: role=tabpanel, hidden unless it is the current view, fades in. */
export const resultsPanel = (id, view) => tabPanel(NAV_ID, id, view);
const ICONS = { usecases: Layers, overview: Briefcase, valuemap: BarChart3 };

/**
 * The tabs themselves (REQ-1550): the run header shows them on the row of the run name; ResultsNav shows them across the top when there is no run header.
 */
export function ResultsTabs({ view, onView, useCaseCount, className = 'justify-center' }) {
  const mobileRow = 'max-sm:flex-nowrap max-sm:gap-x-2 max-sm:[&>button]:min-w-0';
  return (
    <nav aria-label="Results sections" data-results-nav="">
      <Tabs label="Results sections" idBase={NAV_ID} current={view} onPick={onView} className={`${className} ${mobileRow}`}
        tabs={RESULTS_VIEWS.map(({ id, label }) => ({ id, label, icon: ICONS[id], count: id === 'usecases' ? useCaseCount : undefined }))}
        tabAttrs={(t, on) => ({ 'data-results-nav-item': t.id, 'aria-current': on ? 'page' : undefined })} />
    </nav>
  );
}

/**
 * `children` is the use case browser's rail (the Domains tree and the other filters); it shows under the tabs, as the left rail of the
 * Use cases view only. `tabsInHeader`: the run header already shows the tabs (next to the run name), so only the rail is rendered here.
 * Renders two grid items (tabs, rail) for the parent grid.
 */
export default function ResultsNav({ view, onView, useCaseCount, tabsInHeader = false, stickyClass = '', children }) {
  return (
    <>
      {!tabsInHeader && (
        <div className="col-span-full min-w-0">
          <ResultsTabs view={view} onView={onView} useCaseCount={useCaseCount} />
        </div>
      )}
      {view === 'usecases' && (
        <div data-results-nav-body="" className={`z-10 flex min-h-0 min-w-0 flex-col gap-3 md:sticky md:self-start md:overflow-y-auto md:pe-1 ${stickyClass}`}>
          {children}
        </div>
      )}
    </>
  );
}
