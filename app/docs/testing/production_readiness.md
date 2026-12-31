# Production readiness: what must hold for users to trust Inspire

This page answers one question: if Inspire went to production, which checks must be in place so people can trust it, and which of them exist today. The detailed live-test design is in `production_test_plan.md` in this folder. Here each area gets the promise to users, the concrete check, and where it is covered today.

Coverage key. File names are under `app/frontend/test` (FE), `app/backend/test` (BE), `app/agent/tests` (AG) and `app/installer/test` (IN). `T-xxx` ids are steps of the live walk (a person clicks through an installed build). **GAP** means no automated test or walk step proves it yet. New guards added with this page are marked **NEW**.

## 1. Install, upgrade, rollback, uninstall

| Promise | Check | Covered today |
|---|---|---|
| An upgrade keeps all earlier work | Install release N, finish a run, install N+1, reopen the run, documents and apps | BE `upgradeV160.test.js` (one hop, mock App); walk T-UPG-01, T-INS-07. Real N to N+1 over real data: **GAP** (serverless drill) |
| Two runs on an upgraded database do not collide | Both runs write every column | AG `unit/v131_concurrent_migration_test.py` |
| Upgrades only add, never remove | No code drops or renames a column or schema; only scratch or Inspire-owned tables are dropped | **NEW** AG `unit/c806_additive_schema_test.py` (T-806-05) |
| A broken or mismatched release installs nothing | Pinned tag, wrong manifest, partial download | IN `test_release.py`, `test_release_folder.py`, `test_req521_installer.py`; BE `offlineInstall.test.js`, `lockfileRegistry.test.js`. Mismatched manifest live: **GAP** (serverless drill) |
| Skipping versions works or refuses clearly | N-2 to N+1 | **GAP** (serverless drill) |
| Install while a run is active is safe | Installer names the running job and leaves it alone | **GAP** (serverless drill) |
| Rollback is defined | Policy: forward-only additive schema, reinstall of N reads N+1 data | Additive rule NEW (T-806-05). Reinstall of N over N+1 data: **GAP** (serverless drill) |
| Uninstall removes only what Inspire made | Per run, per many runs, all; shared tables kept when others use them | BE `implementUninstall.test.js`, `implementUninstallMany.test.js`, `implementUninstallRunJob*.test.js`, `implementUninstallShared.test.js`; walk T-UNI-01, T-UNI-03. Whole-product uninstall and reinstall inventory: **GAP** (serverless drill) |

## 2. Permissions

| Promise | Check | Covered today |
|---|---|---|
| A non-admin person sees only what they can read | Person token reads, fail closed | BE `sec02_at1_person_reads.test.js`, `sec02_at3_fail_closed.test.js`, `personReads.test.js`, `c44AuthzMatrix.test.js`; AG `test_sec01_at9_viewer_access.py`, `test_sec02_at2_table_level.py`; walk T-SEC-01..10. Real non-admin account end to end: **GAP** (live walk) |
| The App service principal gets only its grants | Static grants, read-back after granting | IN `test_sec01_at2_static_grants.py`, `test_c44_grant_verify.py`, `test_c46_grant_readback_browse.py`, `test_app_users_access.py`; BE `inspireSpGrants.test.js`, `grantScope.test.js`; walk T-INS-03 |
| Let Inspire read / Request access works | Dialog, request, merged requests, unreadable source stopped | FE `accessRequest.test.mjs`, `permissionBus.test.mjs`, `permissionCopy.test.mjs`, `appRefusalGrant.test.mjs`; BE `accessRequest.test.js`, `accessRequestRoutes.test.js`, `sec01_launch_gate.test.js`; walk T-SEC-02, T-SEC-03 |

## 3. Scale

| Promise | Check | Covered today |
|---|---|---|
| About 600 use cases review, filter and zip in bounded time and size | Synthetic 600-row run | BE `c25Scale600.test.js`, `a12ScaleReds.test.js`, `c43ZipBudget.test.js`; FE `c35RunCounts.test.js` |
| 5,000 tables across 60 schemas can be listed and scoped | Picker paging, scope counts, classify budget | BE `d1ScopeCounts.test.js`, `c38d02ClassifyBudget.test.js`, `mapLimit.test.js`, `catalogList.test.js`; AG `unit/a04_domain_graph_scale_test.py`. Live 5,000-table run with real model limits and cost: **GAP** (serverless drill) |
| A 600 use-case run finishes on a real workspace | Wall clock, rate limits, memory | **GAP** (serverless drill) |
| Documents for 600 use cases stay within memory and time | Generate PDF, PPTX, DOCX at 600 | **GAP** (serverless drill) |

## 4. Concurrency

| Promise | Check | Covered today |
|---|---|---|
| Two runs at once do not interfere | Fake-Spark concurrent runs, same asset builds, queue and slots | BE `cc1ConcurrentRuns.test.js`, `cc3SameAssetBuilds.test.js`, `r8RunsQueue.test.js`, `c43QueueMove.test.js`; AG `unit/a07_concurrency_test.py`, `a07_concurrency_merge_test.py`; walk T-587-UI-09 |
| Two people see only their own work | Person B cannot read or cancel person A's run | BE `p59CancelOwner.test.js`, `ownerAuthz.test.js`, `sec01_at8_session_visibility.test.js`, `c38d02PersonB.test.js` |
| Two tabs do not flood the server | Polling load bounded | BE `cc6PollingLoad.test.js`. Real two-tab and two-user live case: **GAP** (live walk) |

## 5. Failure and retry

| Promise | Check | Covered today |
|---|---|---|
| A busy model (503) is retried, then explained | Bounded retry, plain message | BE `busyRetry.test.js`, `w46Retry503.test.js`, `w17CostRetryBounds.test.js`, `bigRetryScreens.test.js`; AG `unit/rc2_busy_retry_test.py`, `v091_llm_cascade_adaptive_timeout_test.py` |
| Timeouts and stalls end in a clear state | Launch deadline, stalled launch, cancel | BE `launchDeadline.test.js`, `launchStalled.test.js`, `runCancelCheck.test.js`, `runFailureReason.test.js` |
| A partial run keeps its results and can resume | Partial output kept, resume | AG `unit/c29_partial_test.py`, `c29_partial2_test.py`, `c37_artifacts_retry_test.py`; BE `runAgain.test.js`. Kill a job mid-run on a real workspace: **GAP** (serverless drill) |

## 6. Data safety

| Promise | Check | Covered today |
|---|---|---|
| Inspire writes only inside its own schema | Output paths, quoting, owned objects | BE `inspireOwnObjects.test.js`, `ownOutputFolder.test.js`, `identQuoting.test.js`, `routeOutputWrites.test.js`; FE `inspireOwnObjects.test.js`; IN `test_local_files.py` |
| No secrets in logs or exports | Redaction of installer and agent logs; App log lines | IN `test_redact.py`; BE `redact.test.js`, `c23Sec_15.test.js`; **NEW** BE `c806LogHygiene.test.js` (T-806-01, T-806-02). A real bug was found: the service principal token refresh logged the identity provider reply. Fixed. Walk T-INS-09 |
| Generated documents carry no customer or internal names | Scan | BE `noCompanyNames.test.js`, `customerJargon.test.js`, `c33DocLeak.test.js` |

## 7. Security

| Promise | Check | Covered today |
|---|---|---|
| Every API route has an access rule | Route policy table and walk | BE `routePolicy.test.js`, `routePolicyGuard.test.js`, `routeWalkCoverage.test.js`, `routeIdentity.test.js`, `c23SecRoutes_01.test.js` |
| Cross-site requests are refused | Origin check | BE `crossSite.test.js`, `bootGuardCsp.test.js` |
| Hostile text in rendered documents is shown as text | Script and attribute injection in SVG pages | **NEW** FE `c806HostileDocText.test.mjs` (T-806-04) |
| No disabled TLS, no shell strings | Source scan | **NEW** BE `c806CodeHygiene.test.js` (T-806-03) |
| Dependencies have no known high advisories | `npm audit`, `pip-audit` | **PARTIAL** BE `depAudit.test.js` pins the backend floors (REQ-806); audited 2026-12: root, backend and shell clean of high/critical after the bump, pip-audit clean; frontend `pptxgenjs`/`image-size` has no fix and is not reachable (browser bundle); CI installs with audit off |
| Prompt injection from table or column text | Hostile metadata through classify and match | **GAP** (live walk) |
| External review | Independent security pass | **GAP** (owner decision) |

## 8. Accessibility and screens

| Promise | Check | Covered today |
|---|---|---|
| Usable at 1280x800, 390 px, 2560 | No horizontal scroll, caps on wide screens | FE `c17RunsFit.ui.test.mjs`, `c27_uipolish_layout.test.mjs`, `ui/a11yAudit.mjs`; walk T-G-02, T-G-03. Phone width of every wizard page: **GAP** (live walk) |
| Right-to-left languages | Arabic brief, documents, run | FE `rc6b11_arabicBrief.test.mjs`; walk T-GEN-06, T-DOC-07. RTL of the whole app shell: **GAP** (live walk) |
| Keyboard and screen reader | Labels, focus | FE `ui/a11yAudit.mjs`; screen reader pass: **GAP** (live walk) |
| Other browsers and zoom | Firefox, Safari, 200 percent zoom | **GAP** (live walk) |

## 9. Documents and exports

| Promise | Check | Covered today |
|---|---|---|
| PDF, PPTX and DOCX fit the page and respect word limits | Geometry, page fill, summary word limit | FE `c33PdfFit.test.mjs`, `c27PdfSize.test.mjs`, `c44OnePage.test.mjs`, `c34CardFit.test.mjs`, `c25AgentPptx.test.mjs`, `c27xDocx.test.mjs`, `c30QualityBarDocs.test.mjs` |
| Numbers agree across documents, app and files | Reconcile one run across artifacts | FE `c49ValueFixtures.test.mjs`, `reviewFigures` tests in BE; scripted cross-artifact check on a real run: **GAP** (serverless drill) |

## 10. Cost and model failures

| Promise | Check | Covered today |
|---|---|---|
| Cost is estimated before a run and bounded on retry | Estimate text, retry caps | FE `buildNextEstimate.test.mjs`; BE `w17CostRetryBounds.test.js`; AG `unit/c25_estimate_plain_text_test.py` |
| A failing model endpoint falls back or says so | Endpoint detection, cascade, summary fallback | AG `unit/v091_llm_endpoint_auto_detection_test.py`, `rc13_summary_fallback_test.py`; BE `modelSelfCheck.test.js`, `req405ModelAccess.test.js` |
| Real spend of a 600 use-case run is known | Token and dollar tally | **GAP** (serverless drill) |

## 11. Observability

| Promise | Check | Covered today |
|---|---|---|
| Support can see what happened | Run log read, failure reason, audit gate | BE `runLogRead.test.js`, `buildDiagnostics.test.js`, `w02AuditGate.test.js`, `w37AuditAllowlist.test.js`; AG `unit/c35_ledgerjoin_test.py`. Usage and audit of a real run: **GAP** (serverless drill) |

## 12. Cloud matrix

| Promise | Check | Covered today |
|---|---|---|
| Works on AWS, Azure and GCP workspaces | Host forms, token flow, identity rules | Walk T-G-07 on one cloud per walk. Per-cloud install and run: **GAP** (live walk, one workspace per cloud) |

## Count

Areas: 12. Rows: 42. Fully covered by a named test or walk step: 19 (4 of them new guards). Rows with a GAP (whole or the live part): 23. Suggested owners: serverless drill for upgrade, rollback, 5,000-table and 600-use-case runs, advisories and cross-artifact checks; live walk for non-admin account, two tabs and users, phone widths, RTL shell, browsers, prompt injection and each cloud; owner decision for an external security review. The five new guards are T-806-01 to T-806-05 in the walk catalog.
