export function linksSummary(found, tableCount, unread = 0) {
  const head = `${found ? `Found ${found} link${found === 1 ? '' : 's'}` : 'No links found'} in ${tableCount} tables.`;
  const gone = Number(unread) || 0;
  return gone > 0
    ? `${head} ${gone} table${gone === 1 ? '' : 's'} could not be read, so links to ${gone === 1 ? 'it were' : 'them were'} not checked.`
    : `${head} Checked declared keys and matching column names.`;
}
