import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import '../../src/index.css';
import RunHeader from '../../src/components/results/RunHeader.jsx';

// REQ-611 fixture: 4 counts, two cards.
const VALUE = { totals: [{ currency: 'USD', amount: 9210000 }], n_calculated: 0, n_estimated: 29, n: 29 };
const root = createRoot(document.getElementById('root'));
window.showHeader = () => flushSync(() => root.render(<div style={{ width: 1100, padding: 16 }}>
  <RunHeader title="Run" business="B" dateText="" onChangeRun={() => {}}
    stats={[['Use cases', 32], ['Avg go/inspire score', '7.4'], ['Value calculated', '22 of 32'], ['MVPs live', 0]]} value={VALUE} counts={{ use_cases: 32, mvps: 0, docs: 1 }} /></div>));
