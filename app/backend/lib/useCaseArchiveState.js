function parseArchived(raw) {
  if (raw === true || raw === false) return { archived: raw };
  return { error: 'archived must be true or false.' };
}

function archiveStatement(table, sessionId, useCaseId, archived) {
  return {
    sql: `UPDATE ${table} SET user_archived = :archived WHERE session_id = ${sessionId} AND id = :id`,
    parameters: [{ name: 'archived', value: String(archived), type: 'BOOLEAN' }, { name: 'id', value: useCaseId, type: 'STRING' }],
  };
}

function archivedOfRow(row) {
  const v = row && row.user_archived;
  if (v == null || v === '') return null;
  return v === true || String(v).toLowerCase() === 'true';
}

module.exports = { parseArchived, archiveStatement, archivedOfRow };
