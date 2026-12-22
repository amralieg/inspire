function archiveStatement(table, sessionId, useCaseId, archived) {
  return {
    sql: `UPDATE ${table} SET user_archived = ${archived ? 'TRUE' : 'FALSE'} WHERE session_id = ${sessionId} AND id = :p0`,
    parameters: [{ name: 'p0', value: useCaseId, type: 'STRING' }],
  };
}

function archivedListStatement(table, sessionId) {
  return { sql: `SELECT id FROM ${table} WHERE session_id = ${sessionId} AND user_archived = TRUE ORDER BY id`, parameters: [] };
}

function archivedIdsOf(rows) {
  return (rows || []).map((row) => String(row?.id ?? '').trim()).filter(Boolean);
}

function archiveFlagOf(raw) {
  return raw === true || raw === false ? { archived: raw } : { error: 'archived must be true or false.' };
}

module.exports = { archiveStatement, archivedListStatement, archivedIdsOf, archiveFlagOf };
