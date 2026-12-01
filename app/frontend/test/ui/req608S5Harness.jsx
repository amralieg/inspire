import { createRoot } from 'react-dom/client';
import '../../src/index.css';
import MeasureSettings from '../../src/components/valueWizard/MeasureSettings.jsx';

const measure = { rows: [{ id: 'a', label: 'Holdout', summary: 'Off' }], editor: <p>editor</p>, values: {}, onKeep: () => {} };
createRoot(document.getElementById('root')).render(<MeasureSettings measure={measure} />);
window.show = () => {};
