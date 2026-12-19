# hz29r4 result (continues hz29r2; rows carried from hz29r2, walks re-run on a build of this branch)
Carried from hz29r2 (no new evidence needed):
REQ-AUD-08 BLOCKED needs a built use case with a deployed App to update; this App has none and no App may be created (duplicate of REQ-019, which also needs a built MVP)
REQ-AUD-10 NOT-WALKABLE runtime self-fix of a failed App tile needs a built MVP App with a corrupted dataset; evidence dev 77dfb9587, agent/tests/unit/aud10_self_fix_test.py 3 passed
REQ-AUD-11 NOT-WALKABLE process gate on REQ-563 (show executive PDFs before shipping), no product surface
REQ-0844 NOT-WALKABLE cancel of a SHOW SCHEMAS still running needs a cold warehouse; evidence dev 77dfb9587, backend/test/launchStalled.test.js 7 of 7 subtests pass incl. "cancels the SHOW SCHEMAS it stopped waiting for"
hz29r2 walk findings on the old build (dev 77dfb9587, bundle index-DCl4bUAC.js, run states read this session): AUD-05 SUCCESS (PASS both viewports); AUD-07 FAIL tabs at y=532/552 (fixed on this branch by 19110c962, not in that build); REQ-797/798/799 FAIL walker click timeout (walker fixed by a7e86e0a8, not in that walk run). Cause: the walks ran against a build older than the fixes, so this session rebuilds from this branch (dev 0b784f894 merged) and re-walks.
WAITING walks-submitted my-aws 5 walks (aud05 aud07 797 798 799) on inspire-c98-wb28r1 served index-ClJTjeDE.js, next: read results folders and write rows
