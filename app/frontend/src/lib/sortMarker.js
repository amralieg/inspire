export const SORTABLE_COLUMNS = ['no', 'name', 'mvp', 'docs', 'score', 'value'];
export const sortMarker = (colSort, key) => (colSort?.key === key ? (colSort.dir === 'asc' ? ' ▲' : ' ▼') : ' ↕');
