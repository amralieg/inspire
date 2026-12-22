export const VIZ_BLOCKS = ['bar', 'line', 'donut', 'gauge', 'spark', 'funnel', 'heat', 'rank', 'delta', 'ring', 'stack', 'map', 'tile', 'timeline'];
export const MOTIONS = ['fade', 'rise', 'slide', 'pop', 'draw', 'count', 'pulse', 'wipe', 'stagger', 'glow'];
export const blockMotion = (kind, motion, reduced) => (!VIZ_BLOCKS.includes(kind) ? null : { kind, motion: !reduced && MOTIONS.includes(motion) ? motion : 'static' });
