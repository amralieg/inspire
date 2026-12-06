// REQ-628b: the one table-election choice list and its one alias map. A value saved under the old name reads as the same choice.
export const TABLE_ELECTION_DECIDE = 'Let go/inspire decide';
export const TABLE_ELECTION_VALID = [TABLE_ELECTION_DECIDE, 'All Tables', 'Transactional Only'];
export const TABLE_ELECTION_ALIASES = { 'Let Inspire Decides': TABLE_ELECTION_DECIDE };

export function canonicalTableElection(value) {
  const text = String(value ?? '').trim();
  return TABLE_ELECTION_ALIASES[text] || text || TABLE_ELECTION_DECIDE;
}
