export const strategyDocEnabled = ({ showcase, mayEdit, sessionId, valueTotals }) => !showcase && Boolean(mayEdit) && Boolean(sessionId) && valueTotals !== undefined;
