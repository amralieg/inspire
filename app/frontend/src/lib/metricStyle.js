import { CircleDollarSign, Gauge, PiggyBank } from 'lucide-react';
import { bestInk } from './docgen/designs/core.js';

// REQ-630: the three headline figures wear one colour and one icon in every app screen. Amr: "Red (value), Green (Discovery cost), Blue (score)".
// Class strings are literal so Tailwind keeps them. METRIC_HEX is for the PDF/PPTX/Excel/infographic exports, which cannot read CSS tokens.
export const METRIC_HEX = { score: '#1D4ED8', value: '#C62A14', saved: '#22C55E' };
// Text on white or sand needs 4.5:1: the saved green is a fill colour, so text uses this shade (REQ-593 D1).
export const SAVED_INK = '#166534';
// REQ-631: METRIC_HEX is for fills and bars; any figure drawn as TEXT on a light ground uses METRIC_TEXT (saved green swapped for the readable shade).
export const METRIC_TEXT = { ...METRIC_HEX, saved: SAVED_INK };
// REQ-631: the same figures on a dark or bold card fill use these lighter tones; metricInk picks whichever of the two reads better on bg.
const METRIC_ON_DARK = { score: '#9DBBFF', value: '#FF9C8A', saved: '#86EFAC' };
export const metricInk = (kind, bg) => bestInk(bg, kind === 'saved' ? SAVED_INK : METRIC_HEX[kind], METRIC_ON_DARK[kind]);

// `!` (important): the unlayered `.glass` fill on StatBox and the card's `bg-surface` would otherwise win and hide the tint (REQ-488).
export const METRIC_STYLE = {
  score: { icon: Gauge, box: 'bg-info-bg! border-info/30', tile: 'bg-info/15 ring-info/25', fg: 'text-info-fg' },
  value: { icon: CircleDollarSign, box: 'bg-db-red-50! border-db-red/30', tile: 'bg-db-red/15 ring-db-red/25', fg: 'text-text-primary' },
  runValue: { icon: CircleDollarSign, box: 'bg-db-red-50! border-db-red/30 bg-db-red-tint!', tile: 'bg-db-red/15 ring-db-red/25', fg: 'text-text-primary' }, // run boxes: wear value.box (REQ-488) plus the pink tint, emitted after the 8% red so it wins (F24); the Review value box keeps the 8% red
  saved: { icon: PiggyBank, box: 'bg-success-bg! border-success/30 [&_.text-text-secondary]:text-text-primary', tile: 'bg-success/15 ring-success/25', fg: 'text-success-fg' },
};
const NEUTRAL = { box: '', tile: 'bg-db-red/10 ring-db-red/15', fg: 'text-text-primary', icon: null };
export const metricStyle = (metric) => METRIC_STYLE[metric] || NEUTRAL;
