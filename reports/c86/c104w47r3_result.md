# c104w47r3 result (REQ-756, REQ-758, REQ-764, REQ-765)
Continues c104w47. Earlier installer run 246992103065975 on my-gcp failed: App compute still STARTING after 5 min (infrastructure, no product fault). Compute is ACTIVE now; dry-run v1.6.2-rc.9-dry rebuilt from 0c2122808, reinstalled on the same scratch App on my-gcp (same profile: the App and fixture tables live there).
REQ-764 PENDING already on origin/dev (24e351d04, 90e09bbff, bef8cdba1; MatchMonitorBoxes.jsx); live walk not yet run
REQ-765 PENDING already on origin/dev (d4c6cff3e, 3971d1b2e, 612238916, af2472ed9; InspireScoreBadge.jsx); live walk not yet run
REQ-758 PENDING four least-privilege service principals created on the scratch workspace (inspire_persona_installer, _runner, _creator, _viewer; workspace-access only); the persona list is not defined in the repo, so it is derived from REQ-597
REQ-756 PENDING
REQ-756 FAIL not delivered: needs two measured benchmark agent runs (App-side classifier vs one big context); none run in this session
