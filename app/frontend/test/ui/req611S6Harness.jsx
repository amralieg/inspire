import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import '../../src/index.css';
import RunHeader from '../../src/components/results/RunHeader.jsx';
import { runRoi } from '../../src/lib/valueModel.js';

// REQ-611 fixture: 4 counts, three cards; ROI over the meets-bar use cases that have a server projection.
const VALUE = { totals: [{ currency: 'USD', amount: 9210000 }], n_calculated: 0, n_estimated: 29, n: 29 };
const proj = (gross, cost) => ({ currency: 'USD', projection: { gross_3y: gross, cost_3y: cost, roi_3y: (gross - cost) / cost } });
window.sample = () => runRoi([
  { uc: { id: 1 }, yearly: proj(300, 100) }, { uc: { id: 2 }, yearly: proj(1000, 900) },
  { uc: { id: 3 }, yearly: { currency: 'USD', projection: { gross_3y: 50, cost_3y: 0, roi_3y: null, gross_only: true } } },
  { uc: { id: 4, elite_status: 'NOT ELITE' }, yearly: proj(9000, 10) }, { uc: { id: 5 }, yearly: null },
]);
const root = createRoot(document.getElementById('root'));
window.showHeader = (roi) => flushSync(() => root.render(<div style={{ width: 1100, padding: 16 }}>
  <RunHeader title="Run" business="B" dateText="" onChangeRun={() => {}} roi={roi}
    stats={[['Use cases', 32], ['Avg Inspire score', '7.4'], ['Value calculated', '22 of 32'], ['MVPs live', 0]]} value={VALUE} counts={{ use_cases: 32, mvps: 0, docs: 1 }} /></div>));
