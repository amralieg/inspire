import { CircleDollarSign, Gauge, PiggyBank } from 'lucide-react';

// REQ-630: the three headline figures wear one colour and one icon in every app screen. Amr: "Red (value), Green (Discovery cost), Blue (score)".
// Class strings are literal so Tailwind keeps them. METRIC_HEX is for the PDF/PPTX/Excel/infographic exports, which cannot read CSS tokens.
export const METRIC_HEX = { score: '#1D4ED8', value: '#C62A14', saved: '#22C55E' };
// Text on white or sand needs 4.5:1: the saved green is a fill colour, so text uses this shade (REQ-593 D1).
export const SAVED_INK = '#166534';

export const METRIC_STYLE = {
  score: { icon: Gauge, box: 'bg-info-bg border-info/30', tile: 'bg-info/15 ring-info/25', fg: 'text-info-fg' },
  value: { icon: CircleDollarSign, box: 'bg-db-red-50 border-db-red/30', tile: 'bg-db-red/15 ring-db-red/25', fg: 'text-db-red-fg' },
  saved: { icon: PiggyBank, box: 'bg-success-bg border-success/30', tile: 'bg-success/15 ring-success/25', fg: 'text-success-fg' },
};
const NEUTRAL = { box: '', tile: 'bg-db-red/10 ring-db-red/15', fg: 'text-text-primary', icon: null };
export const metricStyle = (metric) => METRIC_STYLE[metric] || NEUTRAL;
