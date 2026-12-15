# fix806docsinfo (C70-DOCSINFO-REQ806)
Branch scratch/c83_fix806docsinfo = lane/c68_docsinfo db6c9f867 merged with origin/dev a35464e58 (fast-forward: the lane is already contained in dev). No code change: no lane change was found to slow Review paint or the PDF build.

Before/after on one machine, 2 runs each (app/frontend, node --test, same fixtures; the test's own bars unchanged, 3000 ms paint and 20000 ms PDF):
| commit | w63 first-row paint ms | w86 600-use-case PDF ms |
| lane base 08426ad4c (before pdfPages.js / infographic work) | 599, 769 | 7680, 6221 |
| lane head db6c9f867 | 608, 676 | 6646, 7575 |
| merged with dev (a35464e58) | 602, 1028 | 6592, 6359 |
pdfPages.js is the lazy pdf.js page viewer of the View modal: it is not imported by the PDF builder (agentPdf.js) nor by Review's first paint.

CI evidence (my-uae run 352409976795079, lane db6c9f867): frontend_46of64 W86 pdf600 first attempt 19508 ms PASS, retry 21442 ms FAIL (same code, same bytes 4463059); frontend_37of64 "the first row shows 3817 ms".
Same test on plain dev c7841cd1b in an earlier CI run: "the first row shows 3601 ms" (FAIL) and W86 pdf600 7899 ms; on dev 24f95472f W86 pdf600 11629 ms. So the paint failure predates the lane and PDF time swings 7.9-21 s between runs of unchanged code: CI shard load (64 shards), not a lane regression.

Serverless CI re-run: ci/submit_ci does not exist on this host or in the repo (find / and git ls-files), so I could not run REQ-806 plus docsinfo tests on serverless. Nothing pushed except this file.
Open risk: first paint is 3.6-3.8 s on loaded CI shards for both dev and the lane, so the 3 s bar needs a real paint speed-up (not done: no profile on CI hardware).

R01 BLOCKED no ci/submit_ci tool on host; local before/after shows no lane regression (paint 676 vs 769 ms, PDF 7575 vs 7680 ms), CI failures reproduce on plain dev
BLOCKED ci/submit_ci missing; need its path or a serverless CI submit command
