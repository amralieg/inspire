export const focusSteps = (items, compare) => [...items.map((it) => ({ type: compare ? 'compare' : 'item', id: it })), { type: 'decision' }, { type: 'summary' }];
export const finishSummary = (decisions) => ({ kept: decisions.filter((d) => d.keep).length, dropped: decisions.filter((d) => !d.keep).length });
