// C06_header centring verdict (REQ-110/111). The title centres in the header's free middle region (right edge of the logo to left edge of the avatar), not the viewport. Tolerance stays 40 px.
export const CENTRE_TOL_PX = 40;
export function centreVerdict(g) {
  const lo = Number.isFinite(g.freeL) ? g.freeL : 0, hi = Number.isFinite(g.freeR) ? g.freeR : g.vw;
  const target = (lo + hi) / 2, off = Math.abs(g.cx - target);
  return { off, target, rag: off <= CENTRE_TOL_PX ? 'PASS' : 'AMBER', detail: `title centre ${Math.round(g.cx)} vs free-region centre ${Math.round(target)} (${Math.round(lo)}..${Math.round(hi)}, viewport ${g.vw / 2})` };
}
