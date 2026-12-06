// REQ-608 lane 5 harness: ?c=docs | measure | advanced | sample&layout=tabs|sidebar|home.
import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import '../../src/index.css';
import { ThemeProvider } from '../../src/ThemeContext.jsx';
import { DocsHeader, DocumentsPage, TITLES } from '../../src/components/GenerateDocsPages.jsx';
import MeasureSettings from '../../src/components/valueWizard/MeasureSettings.jsx';
import AdvancedStep from '../../src/components/startWizard/AdvancedStep.jsx';
import AppSample from '../../src/components/AppSample.jsx';

const q = new URLSearchParams(location.search);
const kind = q.get('c');
localStorage.setItem('inspire_theme', 'light');
const NAMES = ['Predict churn', 'Forecast weekly orders', 'Detect fraud', 'Route deliveries', 'Price products', 'Score leads', 'Plan staffing'];
const noop = () => {};
function Docs() {
  const [options, setO] = useState({ layout: 'one', kinds: ['xlsx', 'pdf', 'pptx'] });
  return <div style={{ width: q.get('w') ? Number(q.get('w')) : 1000, padding: 16 }}>
    <DocsHeader names={NAMES} pages={['documents', 'layout', 'include', 'style', 'columns', 'lay_pptx', 'lay_pdf', 'lay_docx', 'vibe', 'review']} pageId="lay_pdf" />
    <DocumentsPage options={options} set={(p) => setO((o) => ({ ...o, ...p }))} />
    <p data-vibe-title>{TITLES.vibe}</p>
  </div>;
}
const measure = { rows: [{ id: 'a', label: 'Value stops when the use case is off', summary: 'Yes' }, { id: 'b', label: 'Hold back a control group', summary: 'No' }], editor: <p>editor</p>, values: {} };
const Adv = () => <div style={{ width: 900, padding: 16 }}><AdvancedStep draft={{ businessName: 'Acme', tables: [{ name: 'a.b.c' }], domains: [{}] }} setDraft={noop} setSlot={noop} onEditStep={noop} summary={{}} /></div>;
const hue = { bg: '#eee', line: '#ccc', ink: '#111', fill: '#ddd' };
const side = { base: { bg: '#fff', card: '#fff', panel: '#f5f5f5', ink: '#111', muted: '#555', line: '#ddd', 'line-strong': '#bbb', brand: '#c00', 'brand-wash': '#fee', 'brand-bd': '#fcc' }, hues: { blue: hue, amber: hue, green: hue, coral: hue, slate: hue } };
const Sample = () => <div style={{ width: 640, padding: 16 }}><AppSample palette={{ light: side, dark: side }} look={{ style: 'a', layout: q.get('layout'), theme: 'light', palette: 'default' }} appName="My App" title="Churn watch" view={q.get('view') || 'fix'} label="sample" /></div>;
const View = { docs: Docs, measure: () => <div style={{ width: 700, padding: 16 }}><MeasureSettings measure={measure} /></div>, advanced: Adv, sample: Sample }[kind];
createRoot(document.getElementById('root')).render(<ThemeProvider><View /></ThemeProvider>);
window.ready = true;
