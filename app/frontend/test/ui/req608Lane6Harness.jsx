import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import '../../src/index.css';
import RunHeader from '../../src/components/results/RunHeader.jsx';
import { ConsultantHours } from '../../src/components/ConsultantHours.jsx';

// REQ-609 fixture: "Walk rc11 B find": 32 use cases, 0 MVPs live, 1 document.
const VALUE = { totals: [{ currency: 'USD', amount: 9210000 }], n_calculated: 0, n_estimated: 29, n: 29 };
const header = (
  <RunHeader title="Walk rc11 B find Use Cases Catalog" business="Walk rc11 B find" dateText="completed 1 Dec 2026 08:12" onChangeRun={() => {}}
    stats={[['Use cases', 32], ['Value calculated', '22 of 32'], ['MVPs live', 0]]} value={VALUE} counts={{ use_cases: 32, mvps: 0, docs: 1 }} />
);
const root = createRoot(document.getElementById('root'));
window.showHeader = () => flushSync(() => root.render(<div style={{ width: 1100, padding: 16 }}>{header}</div>));
window.showSettings = () => flushSync(() => root.render(<div style={{ width: 600, padding: 16 }}><ConsultantHours /></div>));
