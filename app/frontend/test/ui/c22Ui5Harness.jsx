import { createRoot } from 'react-dom/client';
import { useState } from 'react';
import '../../src/index.css';
import MeasureSettings from '../../src/components/valueWizard/MeasureSettings.jsx';
import AppSample from '../../src/components/AppSample.jsx';
import AdvancedStep from '../../src/components/startWizard/AdvancedStep.jsx';

const measure = { rows: [{ id: 'a', label: 'Holdout', summary: 'Off' }], editor: <p>editor</p>, values: {}, onKeep: () => {} };
const palette = { light: { base: {}, hues: {} }, dark: { base: {}, hues: {} } };
function Advanced() {
  const [draft, set] = useState({ businessName: 'Acme', advancedTab: 'goals' });
  return <AdvancedStep draft={draft} setDraft={(p) => set((d) => ({ ...d, ...p }))} setSlot={() => {}} onEditStep={() => {}} />;
}
const root = createRoot(document.getElementById('root'));
window.show = (what, look = {}) => {
  const l = { style: 'a', layout: 'sidebar', palette: 'default', theme: 'light', ...look };
  root.render(what === 'measure' ? <MeasureSettings measure={measure} />
    : what === 'advanced' ? <Advanced />
    : <AppSample palette={palette} look={l} appName="Your App" title="Predict churn" label="sample" />);
};
