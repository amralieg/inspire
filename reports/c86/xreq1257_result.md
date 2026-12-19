# xreq1257 result (REQ-1257, High)
REQ-1257 DUPLICATE 65749d6aa superseded by REQ-806: the PDF-speed goal (600 use case PDF under 20 s) is already on origin/dev (65749d6aa) via 05d216565, 39328c25c, 55b73def8, 994ed220d.
Evidence (my run, inspire-w11, node 24, local Chromium): test/ui/w86Pdf600.ui.test.mjs on dev 65749d6aa: PDF of 600 use cases built in 5894 ms (budget 20000 ms), 4465468 bytes, 1 test PASS.
Earlier attempts: scratch/c98_q1257 (7d8791396/1325c7fc5, Opus review rev1257 MERGE) re-applies the old fix806pdf layout passes but rewrites the same pdfLayout.js/agentPdf.js dev has since changed for the same goal; it is not an ancestor of dev, and dist/ would have to be rebuilt at merge. scratch/c98_q1257g7 reached the same DUPLICATE verdict.
Not reproduced: the row's "about 20% faster layout". q1257g7 measured dev's layout at 14% faster than the old reference (not re-measured here); the user-visible goal (under 20 s) is met with margin. If Amr wants the extra layout speed-up, merge q1257 with a dist rebuild; that is a coordinator choice, not a defect on dev.
NOT-WALKABLE: PDF build speed, no UI row; the passing timing test on dev is the proof. Node-suite serverless CI hold (D-G13-14) respected: no serverless run submitted.
Workspace assets created: none (D-33). Lines (src, tests): +0/-0, +0/-0.
DONE 65749d6aa
