# h1135 result (REQ-1135)
REQ-1135 DUPLICATE of REQ-1162 (ledger row 1474: "R37 PASS at 1440x900 and 1280x800", DONE by walkinst6). The REQ-1135 row is a status relay of a walkinst3 WAITING line; its own cause was walk setup (the walk service principal lacked BROWSE on the scratch catalog), not product code. No product fix, so no test added.
Earlier attempt wb06r4 (branch scratch/c98_wb06r4, DONE e603a864a): readable case of the same check walked PASS at 1440x900 and 1280x800 on build v1.6.2-rc.9 of dev d3e8b1a94 (walk run 606983366265936 my-gcp, 0 console errors, 0 4xx/5xx). Its refusal case was not walked; that is REQ-1162's check.
Dev at this run: dc1836acb. No live walk repeated (nothing new to prove). Nothing created, so nothing to delete under D-33.
Not worked: a fresh refusal-case walk (covered by REQ-1162).
DONE dc1836acb
