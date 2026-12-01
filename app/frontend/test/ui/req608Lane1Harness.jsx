import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import { useState } from 'react';
import { Sparkles, ListChecks, Database } from 'lucide-react';
import '../../src/index.css';
import DrawerShell from '../../src/components/DrawerShell.jsx';
import OptionCards from '../../src/components/OptionCards.jsx';

const OPTS = [{ id: 'a', label: 'Alpha', detail: 'First one.', icon: Sparkles }, { id: 'b', label: 'Beta', detail: 'Second one.', icon: ListChecks }, { id: 'c', label: 'Gamma', detail: 'Third one.', icon: Database }];
function App({ rows }) {
  const [v, setV] = useState('');
  return <DrawerShell fixed label="Fixed" closeLabel="Close" onClose={() => {}} title={<h2>Title</h2>} below={<ol><li>1. Step</li></ol>}
    footer={<button type="button">Next</button>}>
    <OptionCards label="Pick" options={OPTS} value={v} onChange={setV} />
    <div style={{ height: rows * 40 }}>body</div>
  </DrawerShell>;
}
const root = createRoot(document.getElementById('root'));
window.show = (rows) => flushSync(() => root.render(<App rows={rows} />));
