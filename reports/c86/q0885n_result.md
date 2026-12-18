REQ-0885 already on dev: nothing (git log origin/dev --grep=REQ-0885 = 0 commits; grep of tree finds REQ-0885 and rc_milestones only in app/docs/requirements/ledger.md). Missing: no product code is required.
REQ-0885 1440x900 NOT-WALKABLE no UI or code path exists; row is a one-time coordinator order (2026-12-13 "Resume now": lift pause, 6 Sonnet builders, burn <= $16/h, refresh rc_milestones.json, post ETA beat). Ledger records it executed (6 builders dispatched 22:42Z, milestones refreshed 22:43Z) and "not in RC2 scope". Evidence instead: dev base c0272a693, prior result origin/scratch/c98_q0885 dc8b456b2 reached the same conclusion, closing grep above. No App installed, nothing created, nothing to delete.
REQ-0885 1280x800 NOT-WALKABLE same reason as 1440x900.
Recommendation: coordinator closes the row as an operational directive (not a feature or issue); no test can fail-first on a non-code order.
DONE f9667499b
