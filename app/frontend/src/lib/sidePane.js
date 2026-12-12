// RUN-3: the resizable side pane's width. Clamped to [MIN, 70% of the viewport] (never below MIN), saved per person.
import { loadPaneWidth, paneWidth, savePaneWidth } from './paneWidth.js';

export const SIDE_PANE_MIN = 360;
export const SIDE_PANE_PERCENT = 70;
const START = 560;

export const sidePaneLimits = (userKey = '', viewport = globalThis.innerWidth || 1440) => ({
  key: `inspire.side_pane_width.${userKey || 'anonymous'}`,
  min: SIDE_PANE_MIN,
  max: Math.max(SIDE_PANE_MIN, Math.floor((viewport * SIDE_PANE_PERCENT) / 100)),
  start: Math.min(START, Math.max(SIDE_PANE_MIN, Math.floor((viewport * SIDE_PANE_PERCENT) / 100))),
  step: 32,
});

export const clampSidePane = (width, userKey, viewport) => paneWidth(sidePaneLimits(userKey, viewport), width);
export const loadSidePane = (userKey, viewport, storage) => loadPaneWidth(sidePaneLimits(userKey, viewport), storage);
export const saveSidePane = (userKey, width, viewport, storage) => savePaneWidth(sidePaneLimits(userKey, viewport), width, storage);
