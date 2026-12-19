REQ-0891 is a one-off Governor 03 directive of 2026-12-14: "merge docsinfo to dev once CI is green and name the SHA". It is not a code defect.
origin/dev (80ffe7d91) already satisfies it. The docsinfo lane is merged: d9ec17c5b (merge origin/dev into docsinfo, C70-DOCSINFO-REQ806) and 2d911409f (REQ-806 fix, dist rebuilt on dev). The REQ-0891 C70-DOCS-WSLIST-404 lane merged earlier as cc566bc85 (test fixture 181f12027, no assertion changed).
No code change, so no fail-first test applies. The row is an instruction to merge, so there is no UI acceptance check to walk. No App, job or alert was created, so there is nothing to delete (D-33).
REQ-0891 NOT-WALKABLE scratch/c98_m0891 80ffe7d91 already satisfied on dev by 2d911409f and cc566bc85; merge directive, nothing to walk
DONE 80ffe7d91
