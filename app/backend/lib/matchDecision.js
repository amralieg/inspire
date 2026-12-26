'use strict';

function pieceDecisionProblem(report, pieceNo, decision) {
  const pieces = report && Array.isArray(report.pieces) ? report.pieces : [];
  const piece = pieces.find((p) => Number(p && p.piece_no) === pieceNo);
  if (!piece) return `piece ${pieceNo} is not in this use case's match report.`;
  if (piece.status === 'matched') return `piece ${pieceNo} is already matched; there is nothing to choose.`;
  if (decision === 'use_known_data' && !piece.known_data_option) return `piece ${pieceNo} has no known data to use.`;
  return '';
}

module.exports = { pieceDecisionProblem };
