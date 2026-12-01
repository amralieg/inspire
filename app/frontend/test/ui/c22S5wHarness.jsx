import { createRoot } from 'react-dom/client';
import { flushSync } from 'react-dom';
import '../../src/index.css';
import { DocsHeader } from '../../src/components/GenerateDocsPages.jsx';
import AdvancedStep from '../../src/components/startWizard/AdvancedStep.jsx';

const PAGES = ['documents', 'lay_pptx', 'lay_pdf', 'lay_docx', 'include', 'style', 'columns', 'vibe', 'review'];
const DRAFT = { businessName: 'Acme', dataChoice: 'all', scopeCatalogs: [], tables: [], joins: [], domains: [], advancedTab: 'goals' };
const root = createRoot(document.getElementById('root'));
window.show = (what) => flushSync(() => root.render(what === 'docs'
  ? <div style={{ width: 768 }}><DocsHeader names={['One', 'Two']} pages={PAGES} pageId="include" /></div>
  : <div style={{ width: 900 }}><AdvancedStep draft={DRAFT} setDraft={() => {}} setSlot={() => {}} onEditStep={() => {}}><div data-runs>Run list</div></AdvancedStep></div>));
