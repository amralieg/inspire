# c104w87c1 result (REQ-147, REQ-204, REQ-213, REQ-290); rows carried from c104w87 until walked
REQ-147 BLOCKED not walked. Code is on origin/dev (4e54a9aed, 266a80226); earlier results q147n (1cfe79aa6) and c104w29 (f7eaf9233) show the zero-state unit tests passing. Live proof needs a ~93 min MVP build on a data-filter dataset.
REQ-204 BLOCKED not walked. Reuse fix is on origin/dev (e80ada8d6, tests 78dbb5166); q204ns (b07094ea5) shows 24 unit tests passing. Live proof needs a new as-is phase in journey.mjs plus a full MVP build. The remaining failure is tracked in REQ-290.
REQ-213 PASS-NOT-WALKABLE (not re-run here). It is a Python-suite regression list with no UI. Earlier result q213ns (79d11cfab) shows v218/v168/v161 passing on origin/dev, and q213ss (92c9a45ed) covers the other named families.
c104w87c1 setup (my-gcp): branch = c104w87 + merge of origin/dev; dry-run release v1.6.2-rc.9 built (leak scan 0 hits); fixture schema amrali_wwi.c98_c104w87c1_src (customers 120, products 60, orders 200, events 150 rows) created; installer run to scratch App inspire-c98-c104w87c1 in progress.
REQ-290 PRIOR-PASS on dev: c104w04r12 (my-aws) as-is rebuild check PASS at 1440x900 only; not re-walked here yet.
WAITING none-yet install in progress
