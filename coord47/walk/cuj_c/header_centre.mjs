// C06_header centring verdict (REQ-110/111, D-C57-04). The title centres in the header's free middle region (right edge of the logo to left edge of the avatar), not the viewport, but only with edges measured in the live walk (g.measured); otherwise the viewport verdict. Tolerance stays 40 px.
export const CENTRE_TOL_PX = 40;
export function centreVerdict(g) {
  const m = g.measured === true && Number.isFinite(g.freeL) && Number.isFinite(g.freeR), lo = m ? g.freeL : 0, hi = m ? g.freeR : g.vw;
  const target = (lo + hi) / 2, off = Math.abs(g.cx - target);
  return { off, target, basis: m ? 'free-region' : 'viewport', rag: off <= CENTRE_TOL_PX ? 'PASS' : 'AMBER', detail: `title centre ${Math.round(g.cx)} vs ${m ? 'free-region' : 'viewport'} centre ${Math.round(target)} (${Math.round(lo)}..${Math.round(hi)}, viewport ${g.vw / 2})` };
}
