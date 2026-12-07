# WS-CUJ-C 47.8 results (session 3518174583375631)

Scope C: Implement page, Build MVP wizard, build states, the generated App journey across every asset, vibing, versions, roll back, keep-previous side App, uninstall, bulk undeploy, Marketplace route, generated-app tests.
Base lane/c47_integ30 ffd03fb1 on App https://inspire-rc2g-uae-3642885996758754.14.azure.databricksapps.com. Walk harness: copy of WS-DEPLOYWALK coord47/walk/ (state/c47-deploywalk 5b2e625) in coord47/walk/cuj_c/.
Every CUJ runs at 1440x900, 1280x800 and 390 phone, light and dark; no console errors, no 4xx/5xx; one screenshot per REQ row; one RAG per CUJ.
Everything this workstream creates is named with prefix `c47c_`. It uninstalls, vibes or rebuilds only MVPs it built itself. The failure-email field is cleared before every Build (rule 7), and notify_audit.py --fix runs after every walk.

## CUJ catalog (24)

| Id | User goal (home page to outcome) | REQ ids | Needs | Status | Evidence |
|---|---|---|---|---|---|
| C47-CUJ-C01 | Home > run > Build (Implement) page: see each use case card in the right state (Build / Rebuild / Open MVP, spinner while building, value line) | REQ-019, REQ-026, REQ-091, REQ-145, BUG-01 M4 | finished run | NOT STARTED | |
| C47-CUJ-C02 | Build MVP wizard end to end: every output (App, dashboard, Genie, alerts, notebooks), Fast pages vs Delta, folding sections, vibes box, failure-email CLEARED, Build | REQ-001, REQ-003, REQ-009, REQ-010, REQ-141, REQ-142, REQ-166, rule 7 | finished run | NOT STARTED | |
| C47-CUJ-C03 | Watch a build: progress drawer overlays (does not squeeze) the page, shows the right version after reload and after Try again | REQ-143, REQ-356, REQ-386, REQ-026 | build in flight | NOT STARTED | |
| C47-CUJ-C04 | Build is refused before it starts: needs-access / waits-for-access card, plain refusal, grant dialog to copy, Check again re-checks, readiness counts required history | REQ-037, REQ-038, REQ-041, REQ-042, REQ-131, REQ-137, REQ-185, BUG-01 M1 | use case on unreadable or short data | NOT STARTED | |
| C47-CUJ-C05 | A build fails: card offers options (Try again, Change choices and build again), Report issue carries full technical detail | REQ-801, REQ-273, REQ-101, REQ-595e | failed build | NOT STARTED | |
| C47-CUJ-C06 | Open the generated App from the card: header (title centred, one line at 1280), nav, tour button and per-section help | REQ-063, REQ-110, REQ-111, REQ-015, REQ-016, REQ-018, REQ-055, REQ-168 | built MVP | NOT STARTED | |
| C47-CUJ-C07 | Generated App dashboard and KPI: charts load, set a KPI target and the gap line updates, money figures consistent | REQ-061, REQ-067, REQ-068, REQ-013 | built MVP | NOT STARTED | |
| C47-CUJ-C08 | Generated App Ask Genie: open side panel, short answers, tables as tables, plain headers, act on a row ("fix this") | REQ-028, REQ-029, REQ-030, REQ-043, REQ-044, REQ-053, REQ-092, REQ-152 | built MVP | NOT STARTED | |
| C47-CUJ-C09 | Generated App records / Work list: search, filters agree, row actions, merge / unmerge, closed records, no raw ids | REQ-050, REQ-052, REQ-056, REQ-057, REQ-064, REQ-005 | built MVP | NOT STARTED | |
| C47-CUJ-C10 | Generated App alerts: preview, save, pause, delete an alert (no subscriber left behind) | implement/alerts routes, rule 7 | built MVP | NOT STARTED | |
| C47-CUJ-C11 | Generated App Run tab and notebooks: the MVP job runs to SUCCESS, notebooks open, runs carry Inspire tags | REQ-800 (jobs work), REQ-079, REQ-E2E-01 (T-E2E-05) | built MVP | NOT STARTED | |
| C47-CUJ-C12 | From the Build card open every built asset (App, dashboard, Genie space, alerts, notebooks); side-panel asset filter | REQ-019, REQ-091 | built MVP | NOT STARTED | |
| C47-CUJ-C13 | Vibe: Add or change features (add a column, remove a page), rebuild, new version published, unmet asks listed | REQ-045, REQ-046, REQ-047, REQ-062, REQ-186, REQ-204, REQ-800 (vibe) | own built MVP | NOT STARTED | |
| C47-CUJ-C14 | Versions and roll back: versions list shows the live one, roll back to an earlier version, App serves it | REQ-241, REQ-356 | own MVP with 2+ versions | NOT STARTED | |
| C47-CUJ-C15 | Keep-previous vibe: side App published next to the live one, both readable, Genie on the side App, live version stays right | REQ-235, REQ-238, REQ-241, REQ-259, REQ-260 | own built MVP | NOT STARTED | |
| C47-CUJ-C16 | Build next: a sibling use case on the same data builds with the current App's settings (Build Now) or Build custom | REQ-104 | own built MVP | NOT STARTED | |
| C47-CUJ-C17 | Uninstall one MVP from the Build page (shared-App warning when shared); nothing left running (App, jobs, pipelines, Genie, alerts) | REQ-339, REQ-354, REQ-445, REQ-460, REQ-800 (uninstall) | own built MVP | NOT STARTED | |
| C47-CUJ-C18 | Bulk undeploy: select several use cases, undeploy all their Apps at once | REQ-802 | 2+ own built MVPs | NOT STARTED | |
| C47-CUJ-C19 | Bulk build: select several use cases and build them at once (mirror of C18) | REQ-802 (mirror) | finished run | NOT STARTED | |
| C47-CUJ-C20 | Marketplace route: external data from a Databricks Marketplace listing, Request Access when not installed, then used | REQ-594d, REQ-774 | finished run | NOT STARTED | |
| C47-CUJ-C21 | Generated-App test lane end to end: install, run, goals met, jobs succeed, vibe and still works, uninstall leaves nothing | REQ-800, REQ-801, REQ-AUD-09 | own built MVP | NOT STARTED | |
| C47-CUJ-C22 | Rename a use case: the new name shows once on the Build card, wizard header and App title | REQ-023, REQ-144, REQ-155, REQ-063 | built MVP | NOT STARTED | |
| C47-CUJ-C23 | Generated App use case switcher: lists every delivered sibling, stays fresh after a sibling rebuild | REQ-011, REQ-065 | 2 MVPs on one business | NOT STARTED | |
| C47-CUJ-C24 | Generated App Settings: measure, target, Feedback, Report an issue, Reported issues; disabled Save says what is missing | REQ-013, REQ-110, REQ-054, REQ-049 | built MVP | NOT STARTED | |

## Product findings

| Id | Item | Branch | SHA | Status | Evidence |
|---|---|---|---|---|---|
| C47-CUJ-C-F01 | Product: Implement wizard first open shows "did not load in time" until Try again | - | ffd03fb1 (App b1f0c4d0) | DIAGNOSED (brief to coordinator 47 for WS-FIX) | GET /api/inspire/implement/context took 27.5 s and 20.3 s (200) on cold open; /implement/live 9.7 s and /implement/merge-targets 16 s run at the same time; 3.5 s after Try again. Root cause: ImplementWizard.jsx:456 WIZARD_LOAD_TIMEOUT_MS = 20000; at :760 the stall timer sets cancelled = true, so a 200 arriving after 20 s is discarded (data thrown away at the `if (cancelled) return`), not just flagged slow. Fix: on stall show the 'taking longer' note but keep the request and apply its late result (and/or make the cold /implement/context backend route, implementRoutes.js:722, faster). Fail-first UI test: mock /implement/context resolving at 25 s (with __wizardLoadTimeoutMs = 20000), expect the wizard to render the context with no Try again. Evidence: state/c47-cuj-c-setup coord47/ws/cuj_c_setup.md 'F01 evidence' |
| C47-CUJ-C-F02 | Product: Implement step 2 "Permission Required: The App cannot read its sources yet" though App SP effectively holds catalog BROWSE + schema SELECT/USE_SCHEMA on c47_walk (false refusal; blocks every MVP build there) | - | b1f0c4d0 | OPEN (refusal builder diagnosing) | WS-DEPLOYWALK walks mvp_wiz1_20261207T204850Z, mvp_wiz2_20261207T210053Z (permission_2.txt) |

## Files this workstream changes
- inspire-ops: coord47/ws/cuj_c.md, coord47/walk/cuj_c/* (state/c47-cuj-c only).
- inspire product files: none yet. Each lane lane/c47_cujc_<topic> will be announced here before its first edit.

## Status log
- 20:00Z §1a checks: gh amralieg, push true on inspire and inspire-ops; my-uae amr.ali in admins. Box load 102, 17 GB available.
- 20:07Z catalog: 24 CUJs, sent to coordinator 47. Builder brief coord47/walk/cuj_c/BRIEF.md.
- 20:12Z builders 7 of 7 (Sonnet): setup (C02, C03 + own Discover c47c_run1 + 3 MVP builds -> coord47/ws/cuj_c_setup.md on state/c47-cuj-c-setup), buildpage (C01, C16, C19, C22), refusal (C04, C05), appcore (C06, C07, C23, C24), appassets (C08..C12), vibe (C13..C15, owns MVP #2), lifecycle (C17, C18, C20, C21, owns MVP #3). Each pushes state/c47-cuj-c-<topic>. Asked WS-DEPLOYWALK for its Discover/MVP ids to reuse read-only.
- 20:25Z buildpage and lifecycle builders stopped at start: their agent definition's "stop at 1-min load 90" (load 124-132) plus a GitHub clone rate limit on 7 parallel clones. Fixes: D-C47-04 overrides the load stop (memory guard >= 8 GB only); local per-builder clones made from my clone (~/c47/cuj_c/ops_<topic>). Both resumed. WS-DEPLOYWALK: Discover 179667240474257831 FINISHED (bakehouse, 17 days); its MVPs 'mvp' (~22:30Z) and 'chain2' nyctaxi (~23:30Z) reused read-only for C06..C12; our c47c_ MVPs for C13..C18, C21. D-AMR-01..02 noted (failure email cleared by hand; short history must block Build).
- 20:53Z status: c47c_run1 Discover session 1796675406462621738 (job run 255881602235126) RUNNING, launch walk 12/12 PASS. Builders 7 of 7. Box load 232, available memory 4 GB (other sessions' python ~39 GB); no new starts until >= 8 GB. Cost $5.96.
- 21:30Z c47c_run1 Discover TERMINATED SUCCESS (job run 255881602235126). appcore PARTIAL 2e2e6a5 on state/c47-cuj-c-appcore (cujc_appcore.mjs ready; C06 card side on 179667240474257831: MVPS LIVE 0, waits for an MVP). Finding (C04, under diagnosis by 'refusal'): Implement step 2 "Permission Required: The App cannot read its sources yet" on c47_walk although App SP 2b2934d4 effectively holds catalog BROWSE/USE_CATALOG and schema SELECT/USE_SCHEMA: likely false refusal, blocks every MVP build on c47_walk. Memory 7 GB: appcore slot not refilled.
- 22:00Z WS-DEPLOYWALK second chain on integ28: session 1796679541432543588 (run 826351290059887, c47_walk.nyctaxi_trips + sales_franchises), read-only for us; its Build will hit F02 too. Their side finding: Review-step "Merge into" returns 400 on launch (runPlanner.js:157), owned by their lane lane/c47_walk_mergeplan (brief C47-WALK-B2), not a CUJ-C row. F01 diagnosed and briefed to coordinator 47 for WS-FIX.
