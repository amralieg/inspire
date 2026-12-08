// REQ-608 lane 8 harness: ?c=landing | header | grid | domains. window.picked / window.draft expose the state.
import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import '../../src/index.css';
import { ThemeProvider } from '../../src/ThemeContext.jsx';
import LandingPage from '../../src/pages/LandingPage.jsx';
import Header from '../../src/components/Header.jsx';
import CatalogGrid from '../../src/components/startWizard/CatalogGrid.jsx';
import DomainsStep from '../../src/components/startWizard/DomainsStep.jsx';

const q = new URLSearchParams(location.search);
const kind = q.get('c');
if (q.get('theme') === 'dark') localStorage.setItem('inspire_theme', 'dark'); else localStorage.setItem('inspire_theme', 'light');

const list = (names, f) => names.map((n) => ({ name: n, ...f(n) }));
const API = {
  '/api/catalogs': () => ({ catalogs: [{ name: 'main' }, { name: 'sales' }, { name: 'locked_cat', readable: false, inspire_readable: false, owner: 'ops' }] }),
  '/api/catalogs/main/schemas': () => ({ schemas: list(['a', 'b'], (n) => ({ full_name: `main.${n}` })) }),
  '/api/tables/main/a': () => ({ tables: list(['t1', 't2'], (n) => ({ full_name: `main.a.${n}` })) }),
  '/api/tables/main/b': () => ({ tables: list(['t3', 't4'], (n) => ({ full_name: `main.b.${n}` })) }),
};
const apiFetch = async (url) => { const p = url.split('?')[0]; if (!API[p]) throw new Error(`no ${p}`); return API[p](); };

function Grid() {
  const [picked, setPicked] = useState([]);
  window.picked = picked;
  return <div style={{ width: 640, padding: 16 }}><CatalogGrid apiFetch={apiFetch} warehouseId="w" deep picked={picked} onChange={setPicked} /></div>;
}
// 16 tables: REQ-602 (52505cee7) chunkSize = min(100, max(8, ceil(n/6))) gives 2 chunks of 8, so the REQ-640 line reads "4 found, merged to 4." (20 tables would give 3 chunks / 6 domains). Reviewed by coordinator 50.
const TABLES = Array.from({ length: 16 }, (_, i) => `main.s.t${i}`);
function Domains() {
  const [draft, setD] = useState({ businessName: 'Acme', tables: TABLES.map((name) => ({ name })) });
  window.draft = draft;
  return <div style={{ width: 720, padding: 16 }}><DomainsStep draft={draft} setDraft={(p) => setD((d) => ({ ...d, ...p }))} settings={{}} onReady={() => {}} /></div>;
}
const noop = () => {};
const View = { landing: () => <LandingPage onStart={noop} onOpenSetup={noop} releaseTag="v1" />,
  header: () => <Header page="choose" setPage={noop} canMonitor={false} canResults={false} canImplement={false} canRun={false} />,
  grid: Grid, domains: Domains }[kind];
if (kind === 'domains') {
  // Two chunks answer with different domain names: nothing merges (from == to): REQ-640 still shows the "4 found, merged to 4" line.
  const dom = (names) => ({ domains: names.map((n) => ({ name: n, tables: TABLES.slice(0, 3), subdomains: [{ name: `${n} Core`, tables: TABLES.slice(0, 3) }] })) });
  let call = 0;
  window.fetch = async () => new Response(JSON.stringify(dom((call++, [`Sales Growth ${call}`, `Customer Care ${call}`]))), { status: 200, headers: { 'content-type': 'application/json' } });
}
createRoot(document.getElementById('root')).render(<ThemeProvider><View /></ThemeProvider>);
window.ready = true;
