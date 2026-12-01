import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import '../../src/index.css';
import OverviewTable from '../../src/components/results/OverviewTable.jsx';

const UCS = [
  { No: 'AI1-UC3', Name: 'Charlie', _domain: 'Sales', inspire_score: 5 },
  { No: 'AI1-UC1', Name: 'Alpha', _domain: 'Ops', inspire_score: 9 },
  { No: 'AI1-UC2', Name: 'Bravo', _domain: '', inspire_score: 7 },
];
const TOTALS = { use_cases: { 'AI1-UC3': { amount: 300, currency: 'USD', status: 'calculated' }, 'AI1-UC1': { amount: 100, currency: 'USD', status: 'calculated' } } };
window.downloaded = null;
const root = createRoot(document.getElementById('root'));
flushSync(() => root.render(<OverviewTable useCases={UCS} valueTotals={TOTALS} openUseCase={() => {}} onDownload={(rows) => { window.downloaded = rows.map((u) => u.No); }} />));
window.ready = true;
