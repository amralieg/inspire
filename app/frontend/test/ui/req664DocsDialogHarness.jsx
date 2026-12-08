import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import '../../src/index.css';
import GenerateDocsDialog from '../../src/components/GenerateDocsDialog.jsx';

// The dialog on its own with a raw folder, as a caller that does not normalise it would pass it (REQ-664). Every save call is recorded in window.saves.
window.saves = [];
const UCS = [{ id: 'N01-U01', Name: 'Predict churn' }, { id: 'N01-U02', Name: 'Score upsell' }];
const root = createRoot(document.getElementById('root'));
window.show = (folder) => flushSync(() => root.render(
  <GenerateDocsDialog useCases={UCS} values={{}} businessName="Acme" summary={[]} foundations={[]} language="English" folder={folder}
    apiPostJson={async (url, body) => { window.saves.push({ url, body }); return {}; }} inspireDatabase="main.inspire" warehouseId="wh1" sessionId="42" levelNames={[]} runTotal={null} onClose={() => {}} />));
