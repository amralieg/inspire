import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import '../../src/index.css';
import RunHeader from '../../src/components/results/RunHeader.jsx';

// REQ-609: a run with two currencies, each split into a calculated and an estimated part.
const VALUE = { totals: [{ currency: 'USD', amount: 3000000, calculated: 1000000, estimated: 2000000 }, { currency: 'EUR', amount: 500000, estimated: 500000 }], n_calculated: 4, n_estimated: 6, n: 10 };
const root = createRoot(document.getElementById('root'));
window.showHeader = (value = VALUE) => flushSync(() => root.render(
  <div style={{ width: 1100, padding: 16 }}>
    <RunHeader title="Kinds" business="Kinds" dateText="completed" onChangeRun={() => {}} stats={[['Use cases', 10]]} value={value} counts={{ use_cases: 10, mvps: 0, docs: 1 }} />
  </div>));
