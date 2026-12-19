# q1257g7 result (REQ-1257, High)
REQ-1257 DUPLICATE superseded by REQ-806 (the PDF-speed work already on origin/dev, e.g. 05d216565, 39328c25c, 55b73def8, 994ed220d, approved via fixrev807 25cd1397e). origin/dev at f039e503e.
Why not re-applied: the earlier fix (scratch/c98_q1257 7d8791396, branched 1843 commits behind dev) edits the same pdfLayout.js/agentPdf.js that dev has since rewritten for the same goal; re-applying would conflict and its reference layout is the pre-REQ-806 one.
Evidence on origin/dev f039e503e (local run on inspire-w10, frontend test, node 24): test/ui/w86Pdf600.ui.test.mjs PASS, 600-use-case PDF built in 14142 ms (budget 20000 ms), 4465468 bytes.
Throwaway comparison (not committed) of dev's layout against the old branch's reference layout, 600 use cases: output identical page for page (must-keep PASS); layout 3264 ms vs 3799 ms before = 14% faster. The old branch's 85% (15%) threshold is missed by 1 point on this machine, so the row's "about 20% faster layout" is not exactly reproduced; the REQ-806 goal (PDF under 20 s) is met with margin.
Serverless proof: not run (node-suite serverless CI hold D-G13-14); GitHub CI on this branch is the node-suite proof the coordinator cites.
NOT-WALKABLE: PDF build speed, no UI row. Workspace assets created: none (D-33). Lines: +0/-0 src, +0/-0 tests.
DONE f039e503e
