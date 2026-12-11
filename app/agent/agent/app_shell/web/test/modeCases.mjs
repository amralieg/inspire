import { dashboardRoutes, forecastRoutes, plannerRoutes, scenarioRoutes } from './exampleRoutes.mjs';
import { reviewRoutes, versionRoutes } from './planRoutes.mjs';
import { toastSays } from './harness.mjs';

const ACCURACY = { points: 4, series: 1, error: 0.2, bias: 0.1, mase: 1.3, overrides: 0, helped: 0, hurt: 0, lift: null, lift_note: '' };
const planRoutes = (calls) => ({ ...plannerRoutes([], calls), ...versionRoutes('plan').routes, 'plans/performance': ({ json }) => json(200, { version: null, lines: [], missing: '' }) });
const reviewRoutesOf = () => ({ ...forecastRoutes([]), ...reviewRoutes(null, []), 'forecast/accuracy': ({ json }) => json(200, ACCURACY) });

// REQ-072: the 7 modes no published App shows. Each case names the recorded example (the layout the generator emits for that kind)
// and the controls that must be in view. kinds.json holds the layout id and contract; modes.js maps them to the mode.
export const MODE_CASES = [
  { mode: 'Explore', example: 'examples/dashboard.json', routes: () => dashboardRoutes([]), section: 'work', root: '[data-mode-work="explore"]',
    controls: ['tbody tr', '[data-explore-tools]'] },
  { mode: 'Ask', example: 'examples/agent_chat.json', routes: () => ({}), section: 'work', root: '[data-mode-work="ask"]',
    controls: ['[data-genie-full]', '[data-genie-full] .g-in input'] },
  { mode: 'Scenarios', example: 'examples/scenario_lab.json', routes: () => ({ ...scenarioRoutes([], []), 'scenario/saved': ({ json }) => json(200, { scenarios: [], decisions: [], mine: 0, note: '' }) }), section: 'work', root: '[data-mode-work="scenarios"]',
    controls: ['[data-lever="price"]', '[data-scenario-save]'] },
  { mode: 'Plan', example: 'examples/planner.json', routes: planRoutes, section: 'work', root: '[data-plan-section]',
    controls: ['[data-move="new"]', '[data-plan-row="K1"]', '[data-constraints]'] },
  { mode: 'Review', example: 'examples/forecast_cockpit.json', routes: reviewRoutesOf, section: 'work', root: '[data-review-section]',
    controls: ['[data-series="S1"]', '[data-show="risk"]', '[data-series-queue]'] },
  { mode: 'Accuracy', example: 'examples/forecast_cockpit.json', routes: reviewRoutesOf, section: 'performance', root: '[data-accuracy]',
    controls: ['[data-stat="error"]'] },
  { mode: 'Re-solve', example: 'examples/planner.json', routes: planRoutes, section: 'work', root: '[data-plan-section]',
    controls: ['[data-resolve]'],
    act: async (page, solved, info) => {
      await page.locator('[data-plan-section] [data-resolve]').click();
      await toastSays(page, 'Started a new solve: the plan updates when the run ends');
      if (JSON.stringify(solved) !== JSON.stringify([{ page: info.pages[0].id }])) throw new Error(`refresh asked ${JSON.stringify(solved)}`);
    } },
];
