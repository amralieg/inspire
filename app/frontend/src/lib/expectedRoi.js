const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function expectedRoiText(roi) {
  if (!roi) return null;
  const ex = roi.excluded || {};
  const left = [
    ex.below_bar > 0 && `${plural(ex.below_bar, 'use case', 'use cases')} below the quality bar`,
    ex.no_cost > 0 && `${plural(ex.no_cost, 'use case', 'use cases')} with no cost entered`,
    ex.other_currency > 0 && `${plural(ex.other_currency, 'use case', 'use cases')} in another currency`,
  ].filter(Boolean);
  const leftOut = left.length ? `Left out: ${left.join(', ')}.` : '';
  if (roi.roi_3y === null || roi.roi_3y === undefined) return { headline: 'No cost entered', note: [roi.reason, leftOut].filter(Boolean).join(' ') };
  return { headline: `${Math.round(roi.roi_3y * 100)}%`, note: [`Over 3 years, on ${plural(roi.n, 'use case', 'use cases')} that meet the quality bar: (value - cost) / cost.`, leftOut].filter(Boolean).join(' ') };
}
