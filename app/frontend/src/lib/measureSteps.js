export const mergeMeasureSteps = (steps) => steps.filter((s) => s !== 'Measure impact').map((s) => (s === 'Measure' ? 'Measure for value at stake' : s));
