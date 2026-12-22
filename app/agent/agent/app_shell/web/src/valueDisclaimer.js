import disclaimer from './valueDisclaimer.json' with { type: 'json' };
import { valueStripOf } from './valueStrip.js';

// REQ-481: the estimated-value text. One JSON copy here (equal to app/backend/lib/valueDisclaimer.json, a test fails when they differ).
export const VALUE_DISCLAIMER = disclaimer.full;
// REQ-594m: the three disclaimers beside every headline value: an estimate, overlap, already realised.
export const VALUE_DISCLAIMER_POINTS = [disclaimer.full, disclaimer.overlap, disclaimer.realised];

// True when the page shows a calculated currency figure ("Not recorded" and no data count as no number).
export const showsMoney = (page, data) => Boolean(valueStripOf(page, data, null)?.kpi?.now) && valueStripOf(page, data, null).kpi.now !== 'Not recorded';

export const chartShowsMoney = (chart) => (chart?.y || []).some((measure) => measure?.format === 'currency');

const BAND = 44;
export function withDisclaimer(chart, option) {
  if (!option || !chartShowsMoney(chart)) return option;
  const room = (grid) => ({ ...grid, bottom: (typeof grid?.bottom === 'number' ? grid.bottom : 40) + BAND, containLabel: true });
  const grid = Array.isArray(option.grid) ? option.grid.map(room) : room(option.grid);
  const note = { type: 'text', left: 12, bottom: 6, style: { text: VALUE_DISCLAIMER, width: 560, overflow: 'break', fontSize: 10, fill: '#555' } };
  return { ...option, grid, graphic: [...[].concat(option.graphic || []), note] };
}
