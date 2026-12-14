# C76 triage result (scope: 20 features + 14 High issues, per coordinator scope change)

Source: origin/dev at triage time, `git log --grep`, `git grep`. Steps below come from code, tests and the walk README, not from a live run. Nothing was walked here. File: reports/c76/triage.tsv (34 rows, one per id; count check below).

## Counts
| Class | Rows |
|---|---|
| NEEDS-WALK | 20 |
| NEEDS-BUILD | 4 (REQ-574, C66-C47004-CHIP, C72-GENAPP-NODECISION, C75-VALUETOTALS-403) |
| NOT-CODE | 6 (REQ-431, REQ-070, REQ-AUD-14, REQ-C65-005, REQ-C65-007, REQ-C64-WSCONTEND) |
| ON-DEV | 3 (REQ-585, C70-DOCSINFO-REQ806, C74-FIX616-CATALOG-LITERAL) |
| DUP | 1 (C72-INFOGRAPHIC-NOT-IN-DOCLIST of REQ-574) |
| Total | 34 of 34 requested ids, each exactly once |

## Findings for the coordinator
- Four fixes exist on scratch branches that are NOT on dev: scratch/c75_fixtotals403 (7641c6359), scratch/c75_gen500 and c75_gennodec (6dbc404f1), scratch/c75_fix574 and c75_fixdoclist (b8fdce6f9, 54f266b9f). Their rows are NEEDS-BUILD only because of the merge; no new code is needed.
- REQ-C65-005, REQ-C65-007 and C64-WSCONTEND have no ask text in the ledger, dev or any branch I searched. Class NOT-CODE is a placeholder: supply the original ask.
- 30 smallest NEEDS-BUILD rows: the scope change left only 4 NEEDS-BUILD rows, so the list is those 4, smallest first: C75-VALUETOTALS-403 (one branch merge, backend check), C66-C47004-CHIP (merge gen500), C72-GENAPP-NODECISION (merge gennodec), REQ-574 (merge fix574; also closes C72-INFOGRAPHIC...). The earlier 417-row triage was not done.
- Most rows in the 417 open-row ledger were not classified (scope change).

## Walk scripts under app/scripts/live_walk (all run via submit_walk.py on a my-aws/my-gcp/my-adp profile, never my-uae)
smoke.mjs (home, all viewports), journey.mjs (wizard to Discover, review), journey_docs.mjs (generate and download every document kind), matrix.mjs (read-only screens), probe800.mjs (generated-App lifecycle), probe515.mjs, walk616*.mjs (catalog, wizard, archive, own). None exists for: REQ-AUD-03, REQ-593a, REQ-634, REQ-812, C70-CASEPLAN-400, C72-VALUE-NODATA, C66-DOCS-EXPORT404, C67-START-SYNC-ROUTES, REQ-C65-006 (UI tests only). Generated-App walk `walkgen_card.mjs` lives in a workspace folder, not in the repo.

## Walk steps (each at 1440x900 and 1280x800; pass = expected visible result, no console error, no 4xx/5xx)
Common start: open the installed App URL, sign in as the walk identity. Reviewer reads results.json.

- REQ-102 | Start wizard, Measure step. Click each of the six measuring options in turn (cost of losing, equation, data figure, fixed amount, vibe box). Expect one decision per screen, option inputs visible, nothing jammed on one line, Next enabled once filled. Script: none (journey.mjs passes the wizard but does not open each option).
- REQ-189, REQ-E2E-01 | Start wizard, pick tables, Discover, wait; Review, open a use case; Documents, generate all; Build, build one MVP; open generated App, ask Genie, open dashboard, vibe a change. Expect every step completes with no error banner and App/dashboard/Genie/alert green. Script: journey.mjs --phase start then --phase review --wait, then journey_docs.mjs; the Build and App half has no script.
- REQ-445 | Build page, generated App: Screen > Work, One by one, All records, Genie in App, value chip; Build page, Uninstall the App. Expect One by one offers the same records as "Signals to decide N", no empty series, uninstall leaves no App/job. Script: probe800.mjs (lifecycle); card walk is a workspace script.
- REQ-506 | Generated App home. Expect few tabs, value gained at top next to the user, Genie replies with buttons, lists, charts, little text. Script: none.
- REQ-593a | Open the App as a non-owner user. Expect data lists only what that user can read, a Request Access button on unreadable tables, no read through the service principal. Script: none (needs second identity).
- REQ-AUD-03 | Run discovery on each matrix cell: catalog only the deployer reads, RLS/CLS table, inaccessible table. Expect Request Access or a named reason, never silent empty, customer tables unchanged. Script: none.
- REQ-608 | Open every page (Start, Runs, Review, Documents, Build). Expect 0 hidden choices, constant header, readable contrast in both themes. Script: smoke.mjs plus matrix.mjs; probe.js acceptance is in docs/testing/req608_ui_audit.md.
- REQ-616 | Click every control on every page. Expect zero console, page and 4xx/5xx errors. Script: walk616.mjs, walk616_wizard.mjs, walk616_archive.mjs, walk616_own.mjs.
- REQ-620 | Review, select all use cases, Documents > Generate PPTX, Infographic, PDF, Excel, then download each. Expect four files that open, no cut-off pages. Script: journey_docs.mjs.
- REQ-634 | Build, one MVP with Dashboard and Alert on; open App, Dashboard, Genie space (T-APP-01..05, T-USE-01..05, T-DASH-01). Expect all load with data, no visual defects. Script: none.
- REQ-800 | Build page: install generated App, run, check goals, vibe an added feature, Uninstall. Expect jobs succeed, App still works after vibe, after uninstall no App, job, pipeline, warehouse or run remains. Script: probe800.mjs.
- REQ-812 | Review or Overview, use case priority chart. Expect curved dashed tier bands (Leaders, Major Players, Contenders, Participants), bubbles sized by value, leader-line labels readable at both sizes. Script: none.
- REQ-C47-004 | Generated App Genie, click each suggestion chip. Expect an answer, not an off-topic refusal and no 500. Script: walkgen_card.mjs (workspace); needs c75_gen500 merged first.
- REQ-C65-006 | Runs (Choose) with a run whose two builds both failed. Expect "0 MVPs built, 2 failed", header Inspire icon square and loaded (tab icon same), score/value/saved boxes aligned in columns across rows. Script: none (c65Wk2.ui.test.mjs only).
- C66-DOCS-EXPORT404 | Discover business A, then Discover A again, then Documents of run 1. Expect run 1 docs still download, no 404. Script: journey_docs.mjs after two runs.
- C67-START-SYNC-ROUTES | Start wizard: plan, match, accept, run launch, demo data, Implement submit, Generate Genie. Expect each shows progress and completes, none times out at the proxy. Script: journey.mjs covers plan/launch only.
- C70-CASEPLAN-400 | Value dialog, set a model filter to the text "null" and calculate. Expect no 400, filter treated as is-not-null or none. Script: none.
- C70-DOCS-WSLIST-404 | Overview of a completed and of a live run. Expect docs list shows only when the run folder exists, no 404 in network. Script: matrix.mjs (read-only Overview).
- C72-VALUE-NODATA | Value dialog on a use case whose tables hold no rows. Expect a clear "no data" fallback value, no empty crash. Script: none.
- Rows REQ-585, C70-DOCSINFO-REQ806, C74-FIX616-CATALOG-LITERAL are ON-DEV with tests; a walk is optional (REQ-585 UI items 6 to 10 only).
