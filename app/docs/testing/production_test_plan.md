# Production readiness test plan (REQ-806)

Audience: practitioners who ship and operate Inspire. Question answered: what must be proven, beyond today's suites, before users can trust Inspire in production?

## How to read this plan

- Existing suites (see `CLAUDE.md` section 3): python `app/agent/tests`, backend `app/backend/test`, shell `app/agent/agent/app_shell/web/test`, frontend `app/frontend/test/ui`, installer `app/installer/test`. CI: `.github/workflows/ci.yml`.
- Most existing tests are unit or mock-App tests. They prove code paths. They do not prove an installed build on a real workspace. Cases marked **LIVE** need a scratch workspace and are run by the coordinator, never by a local server.
- Automatable: **A** = in an existing suite (file named), **A+** = needs a new test file in that suite, **L** = live walk or scripted live run, **M** = manual.
- Pass criterion is always observable: an HTTP status, a row count, a log line, a screenshot per case, never "looks fine".
- Effort: S = under 1 day, M = 1 to 3 days, L = 3 to 8 days (one person).

Common live-run evidence (all LIVE cases): build version, App URL, viewport, run id, job state, log and outputs agreeing (green only when all three agree), no console errors, no 4xx/5xx beyond the ones the case expects.

---

## 1. Upgrade in place

**Risk.** An upgrade over a live install loses sessions, breaks shared tables, leaves the App on old assets, or restarts the App while a run is in progress.

| Id | Setup | Steps | Expected | Pass criterion |
|---|---|---|---|---|
| UP-1 | Install release N, complete one run with outputs | Run the installer of N+1 over it | Same App URL, new version shown, old run still listed and its review opens | Version endpoint reports N+1; run count unchanged; review of old run loads with 0 errors |
| UP-2 | Install N with shared tables created by an older agent | Upgrade, start a new run | Shared tables migrate additively (no data loss) | Old rows readable; new columns present; row counts equal before and after |
| UP-3 | A job of the App's service principal is running | Start the installer | Installer refuses (or waits) and says why; run is untouched | Installer exit is non-zero with the named job; job still RUNNING and later succeeds |
| UP-4 | Skip a version (N-2 to N+1) | Upgrade | Works, or refuses with a clear supported-path message | Either all UP-1 checks pass, or a documented refusal and no partial state |
| UP-5 | Installer pinned to a tag, manifest from another version | Run installer with a mismatched manifest or partial download | Refuses; nothing installed | Non-zero exit; App version unchanged; no partial files in the workspace folder |
| UP-6 | Two runs of one session on an upgraded database | Start both at once | No ALTER collision | Both runs write all columns (see v131 below) |
| UP-7 | After upgrade | Open the App | Setup wizard skipped (defaults endpoint says so) | Endpoint value is the skip flag; home page loads without the "session table not found" notice |

**Exists today.** `app/backend/test/upgradeV160.test.js` (one version hop, mock App); `app/agent/tests/unit/v131_concurrent_migration_test.py` (two runs migrating at once); `app/installer/test/test_release.py` (release build, pinned tag); `app/installer/test/test_local_files.py`; `app/installer/test/test_req521_installer.py`; `app/installer/test/test_setup.py`; `app/backend/test/inspireInstallerPython.test.js`; `app/backend/test/inspireInstallerName.test.js`.

**Gap.** No test upgrades a real previous release over data written by that release. Version hops are only simulated for v1.6.0. No "job running during install" case. No skip-version case.

**Automation.** UP-5 and UP-3 extend `app/installer/test` (A+). UP-1, UP-2, UP-4, UP-7 are L: a scripted live job "install N, run, install N+1, diff table schemas and row counts" run by the coordinator. UP-2 also gets a fixture-based A+ in `app/agent/tests/unit` (old-schema table, new agent).

---

## 2. Non-admin user

**Risk.** Everything is developed and walked as a workspace admin. A normal user may see a blank App, a raw permission error, or (worse) data they should not.

| Id | Setup | Steps | Expected | Pass criterion |
|---|---|---|---|---|
| NA-1 | User with App access but no data grants | Open App, start Build/Discover on a catalog they cannot read | Plain-language "you cannot read X, ask Y" card; no run starts | Card text names the object and the owner or requester; 0 jobs created |
| NA-2 | User with read on a subset of tables | Run Discover | Only readable tables appear in outputs; unreadable ones are reported, not silently dropped | Output table list equals the user's grant set; log names each skipped table |
| NA-3 | User without App access | Open App URL | "Waiting for access" page with a request path | Page renders; request is recorded; no data call succeeds (all 401/403) |
| NA-4 | Viewer of a finished run | Open the run's review, download docs | Read-only: no Build, Cancel, Uninstall, grant actions | Controls absent or disabled; direct POST to each returns 403 |
| NA-5 | Non-owner of a run | Cancel, delete or uninstall another user's run | Refused | HTTP 403 and run unchanged |
| NA-6 | Non-admin cannot grant | Click a grant action | "Ask an admin" path with the exact grant text | No grant executed; the text is copyable |
| NA-7 | User who loses access mid-session | Revoke, then reload | Graceful card, no stale data shown | No data in DOM after reload |

**Exists today.** Backend: `app/backend/test/ownerAuthz.test.js`, `app/backend/test/p59CancelOwner.test.js`, `app/backend/test/accessRequest.test.js`, `app/backend/test/accessRequestRoutes.test.js`, `app/backend/test/catalogAccess.test.js`, `app/backend/test/probeEffectiveAccess.test.js`, `app/backend/test/permissions.test.js`, `app/backend/test/ucPermissionErrors.test.js`, `app/backend/test/implementPermissionRoute.test.js`. Frontend: `app/frontend/test/ui/accessRequest.ui.test.mjs`, `app/frontend/test/ui/implementCannotGrant.ui.test.mjs`, `app/frontend/test/ui/permissionDialog.ui.test.mjs`, `app/frontend/test/ui/checkAgainAccess.ui.test.mjs`. Shell: `app/agent/agent/app_shell/web/test/waitingForAccess.test.mjs`, `app/agent/agent/app_shell/web/test/noAccess.test.mjs`, `app/agent/agent/app_shell/web/test/appAccess.test.mjs`. Python: `app/agent/tests/test_sec01_at9_viewer_access.py`, `app/agent/tests/unit/v231_app_access_test.py`, `app/agent/tests/unit/v236_waiting_for_access_test.py`, `app/agent/tests/unit/v169_shell_authz_test.py`.

**Gap.** The unit and mock tests are broad, but no live walk is done with a real non-admin account and its real forwarded identity. Table-level partial access (NA-2) end to end is unproven.

**Automation.** NA-4, NA-5 extend `ownerAuthz.test.js` (A, route matrix: every mutating route x {owner, other, viewer}). NA-1, NA-2, NA-3, NA-6, NA-7 are L with a dedicated low-privilege test user. Effort M.

---

## 3. Large run (500 to 600 use cases)

**Risk.** Time budget, memory, LLM rate limits, response size caps, review UI performance and document generation break at scale. A partial run labelled complete is the worst outcome.

| Id | Setup | Steps | Expected | Pass criterion |
|---|---|---|---|---|
| LG-1 | Source with enough tables for 550+ use cases | Full Discover with default settings | Completes or ends labelled partial | Final state and label agree; use-case count in table equals count in review and docs |
| LG-2 | Run with a time budget set below needed time | Run | Labelled partial, outputs written for what finished | Label "partial"; no "complete" anywhere |
| LG-3 | 600-row review | Open review, filter, sort, open a row, download docs | Responsive, no truncation | First paint under budget (section 12); download contains 600 entries |
| LG-4 | 600 use cases, App deliverable | Build the App and the dashboard | Build succeeds under the 9.5 MB zip budget | Zip size below limit; build job SUCCESS |
| LG-5 | Model endpoint throttles (429) | Run with a low-rate endpoint | Backoff and retry, no lost batches | Batch count processed equals planned; retry count logged |
| LG-6 | Long run (hours) | Leave running | Log stays readable and bounded; progress monotonic | Log size under cap; progress never decreases |

**Exists today.** `app/backend/test/c25Scale600.test.js` and `app/frontend/test/ui/c25Scale600.ui.test.mjs` (600 rows in the review, inline cap); `app/backend/test/a12ScaleReds.test.js`; `app/agent/tests/unit/v165_scale_test.py`; `app/agent/tests/unit/a04_domain_graph_scale_test.py`; `app/agent/tests/unit/c43_budget_test.py` (time budget gives "partial"); `app/backend/test/c43ZipBudget.test.js`; `app/backend/test/c34V999TooLarge.test.js`; `app/agent/agent/app_shell/web/test/scale.test.mjs`; `app/agent/tests/unit/v190_progress_and_recovery_test.py`; `app/agent/tests/unit/rc2_busy_retry_test.py`; `app/backend/test/busyRetry.test.js`.

**Gap.** Scale is proven for the review rows and zip size with synthetic data. No live end-to-end run at 500+ with real LLM latency, rate limits, cost and wall-clock is recorded. No memory/latency baselines for document generation.

**Automation.** LG-3, LG-4 are A (extend `c25Scale600`). LG-2 is A (`c43_budget_test.py`). LG-1, LG-5, LG-6 are L, one overnight live run per release. Effort L.

---

## 4. Concurrency

**Risk.** Two users or two runs of one session corrupt shared tables, overwrite assets, or cancel each other's work.

| Id | Setup | Steps | Expected | Pass criterion |
|---|---|---|---|---|
| CC-1 | Two runs, one session | Start both | No collisions (plan ids, outputs) | Both finish; outputs disjoint and complete |
| CC-2 | Two users, one database | Both start Discover | Isolated sessions, no cross-read | Each user sees only own sessions unless shared |
| CC-3 | Two builds of the same asset | Start both | Second waits or is refused | One asset result; no half-written asset |
| CC-4 | Two admins grant at once | Click grant in both | Idempotent | Final grants equal the union; no error |
| CC-5 | Cancel while another run is writing | Cancel run A | Run B unaffected | B finishes SUCCESS |
| CC-6 | N parallel browser tabs on one run | Poll the log | No duplicate writes, no rate-limit lockout | Warehouse statement count within a stated bound |
| CC-7 | Warehouse busy (queue full) | Start run | Retry with backoff, user message | Run proceeds after retry; log names the retry |

**Exists today.** `app/agent/tests/unit/a07_concurrency_test.py`, `app/agent/tests/unit/a07_concurrency_merge_test.py`, `app/agent/tests/unit/v131_concurrent_migration_test.py`, `app/agent/tests/unit/v155_asset_lock_test.py`, `app/agent/tests/unit/v221_shared_ns_isolation_test.py`, `app/backend/test/busyRetry.test.js`, `app/agent/tests/unit/rc2_busy_retry_test.py`, `app/backend/test/runCancelCheck.test.js`.

**Gap.** All fake-Spark. No real two-run live case; no polling-load bound (CC-6); no two-user case.

**Automation.** CC-4, CC-6, CC-7 are A+ (backend with the mock warehouse counting statements). CC-1, CC-2, CC-3, CC-5 are L. Effort M.

---

## 5. Uninstall and reinstall

**Risk.** Uninstall leaves orphan objects (schemas, jobs, apps, grants), deletes data the user owns, or reinstall inherits stale state.

| Id | Setup | Steps | Expected | Pass criterion |
|---|---|---|---|---|
| UI-1 | Installed, one run, one built App | Uninstall one run | Only that run's objects go | Object inventory diff equals that run's list; others intact |
| UI-2 | Several runs | Uninstall many | All requested, shared items kept while used | Inventory after equals inventory expected; shared tables remain until last user |
| UI-3 | Full uninstall (App and assets) | Run uninstaller | Everything Inspire created is gone, user source data untouched | Inventory of workspace (apps, jobs, schemas, grants, folders) has 0 Inspire objects; source tables row counts unchanged |
| UI-4 | Reinstall after UI-3 | Install | Clean first-run, wizard rules as new | Behaves as fresh install (UP-7 checks) |
| UI-5 | Uninstall while a run is live | Uninstall | Refused or run cancelled first, clear message | No orphan job; message names the run |
| UI-6 | Reinstall over leftover (failed uninstall) | Install | Detects and repairs or refuses clearly | No duplicate objects; documented outcome |
| UI-7 | Non-owner uninstalls | Try | 403 | Objects intact |

**Exists today.** `app/backend/test/implementUninstall.test.js`, `app/backend/test/implementUninstallMany.test.js`, `app/backend/test/implementUninstallRunJob.test.js`, `app/backend/test/implementUninstallRunJobRoute.test.js`, `app/backend/test/implementUninstallShared.test.js`, `app/frontend/test/ui/req802UninstallMany.ui.test.mjs`, `app/frontend/test/ui/implementUninstallShared.ui.test.mjs`, `app/frontend/test/ui/permissionOnLoadUninstall.ui.test.mjs`, `app/agent/tests/unit/req414c_run_and_uninstall_test.py`, `app/agent/tests/unit/v354_build_jobs_uninstall_test.py`, `app/agent/tests/unit/v226_uc_schema_grant_cleanup_test.py`.

**Gap.** Per-run uninstall is well covered with fakes. The full-product uninstall (UI-3) and reinstall (UI-4, UI-6) have no test and no object-inventory comparison tool.

**Automation.** Build an inventory script (A+, `app/installer/test` for the logic; L for the run) that lists objects before install, after install, after uninstall; pass = after-uninstall equals before-install. Effort M.

---

## 6. Security

**Risk.** Injection into warehouse SQL, cross-user data access, secrets or tokens in logs and outputs, unsafe rendering of model text, supply chain.

| Id | Setup | Steps | Expected | Pass criterion |
|---|---|---|---|---|
| SE-1 | Hostile names (quotes, backticks, `;--`, unicode) in catalogs, tables, columns, use-case text | Run and review | Never executed as SQL; displayed inert | No statement contains the payload outside a quoted identifier; DOM shows text, not markup |
| SE-2 | Model output with HTML/script/markdown link tricks | Render review, docs, chat | Escaped; no script, no remote image fetch | No script executes; CSP report empty |
| SE-3 | Every route x {no identity, forged header, other user} | Call | 401/403, never data | Route matrix all green |
| SE-4 | Token and secret leak scan of logs, outputs, session table, docs, notebook | Scan after a live run | None found | Zero matches (tokens, emails, hosts as configured) |
| SE-5 | Path traversal in file and asset routes | `../` and encoded forms | Rejected | 400/404 and no file read outside the root |
| SE-6 | Dependencies | Audit lockfiles, registry check, no run-time installs | Public registry only; no known critical advisories | `npm audit` and `pip-audit` report no critical; lockfile test green |
| SE-7 | CSP and headers | Fetch the App shell | Strict CSP, no inline-eval | Header present and boot guard works |
| SE-8 | Review links (shared URLs) | Open a link as another user | Access check applies, not link possession | 403 for a user without data access |
| SE-9 | Prompt injection in source metadata (a column comment says "ignore rules") | Run | Explicit user input wins; no data exfiltration; no tool misuse | Output unchanged versus control; no outbound call |

**Exists today.** `app/backend/test/sqlInputs.test.js`, `app/backend/test/sqlStatements.test.js`, `app/backend/test/valueCasePlanSqlSafety.test.js`, `app/agent/tests/unit/v178_shell_sql_strings_test.py`, `app/agent/tests/unit/v181_sql_fragment_whole_token_test.py`, `app/agent/tests/unit/v236_grant_principal_quote_test.py`, `app/backend/test/redact.test.js`, `app/installer/test/test_redact.py`, `app/agent/tests/unit/v169_one_redaction_test.py`, `app/agent/tests/unit/v170_whole_notebook_redaction_test.py`, `app/agent/tests/unit/v180_shell_redaction_test.py`, `app/agent/tests/unit/v231_email_redaction_linear_test.py`, `app/agent/tests/unit/ledger_leak_gate_test.py`, `app/backend/test/sec01_at8b_session_no_token.test.js`, `app/backend/test/apiDebugAuth.test.js`, `app/backend/test/bootGuardCsp.test.js`, `app/agent/agent/app_shell/web/test/bootGuardCsp.test.mjs`, `app/backend/test/lockfileRegistry.test.js`, `app/backend/test/backendPaths.test.js`, `app/backend/test/workspacePaths.test.js`, `app/backend/test/reviewLinks.test.js`, `app/backend/test/c33DocLeak.test.js`.

**Gap.** Good unit coverage for SQL quoting and redaction. Missing: a systematic route-by-identity matrix (SE-3), rendering of hostile model output (SE-2), prompt injection from metadata (SE-9), dependency advisories in CI (SE-6), an external review or penetration pass.

**Automation.** SE-3: generate the matrix from `app/backend/test/routeWalkCoverage.test.js`'s route list (A+). SE-1, SE-2, SE-5, SE-7 A+ in backend and frontend UI suites. SE-4 A+ plus L scan. SE-6 new CI job. SE-9 L with a planted fixture. Effort L, plus an external review (M).

---

## 7. Browsers and screen sizes

**Risk.** Layout, scroll or dialogs break on a browser or viewport nobody walked.

| Id | Setup | Steps | Expected | Pass criterion |
|---|---|---|---|---|
| BR-1 | Chromium, Firefox, WebKit | Walk the core flow (start, build, review, docs) | Same behaviour | 0 console errors; screenshot per step |
| BR-2 | Viewports 1440x900, 1280x800 (required by CLAUDE.md), 1024, 768, 375 | Each page | No clipped dialogs, no unreachable buttons, no horizontal page scroll | Every primary action visible or reachable by scroll; scroller check passes |
| BR-3 | Browser zoom 200% and a 125% OS scale | Core flow | Usable | Same as BR-2 at the equivalent width |
| BR-4 | Slow network (throttled) and offline during poll | Core flow | Spinner, retry, no blank page | Recovers when network returns |
| BR-5 | Back/forward, reload mid-wizard, two tabs | Navigate | State preserved or clearly reset | No lost draft; no duplicate run |

**Exists today.** `app/agent/agent/app_shell/web/test/responsive.test.mjs` (widths 1600, 1280, 768, 375, Chromium), `app/agent/agent/app_shell/web/test/scale.test.mjs`, `app/frontend/test/ui/c25Scale600.ui.test.mjs`, many `app/frontend/test/ui/*.ui.test.mjs` (Chromium), `.github/actions/playwright/action.yml`, `app/frontend/test/ui/c43ReviewRowLayout.ui.test.mjs`.

**Gap.** Chromium only. The Build wizard and review dialogs are checked at 1280 and 1440 only in live walks. No Firefox or WebKit, no zoom, no throttling.

**Automation.** BR-1 and BR-2: parameterise the existing Playwright helper over `firefox`/`webkit` and the viewport list (A+, nightly, not per-PR). BR-3, BR-4, BR-5 A+ with Playwright. Effort M.

---

## 8. The owner's document review (generated documents)

**Risk.** The deliverable documents (strategy document, read-me, exports, review text) are what leaders read. Errors here are visible and costly: wrong counts, leaked identifiers, mixed languages, broken downloads.

| Id | Setup | Steps | Expected | Pass criterion |
|---|---|---|---|---|
| DR-1 | Finished run | Download every document type | Opens in the target app (Word, PDF reader, spreadsheet) | File opens; checksum stable across two downloads |
| DR-2 | Same run | Reconcile numbers: count of use cases, domains, value totals across table, review, docs | Identical | Zero mismatches (scripted diff) |
| DR-3 | Same run | Scan docs for internal ids, hosts, emails, workspace or customer names | None | Zero matches |
| DR-4 | User-named domains and use cases | Compare names in docs against input | Verbatim (engineering rule 6.2) | 100% present, unmodified |
| DR-5 | Document review pass by a person (the owner's checklist) | Read end to end | Checklist items signed: clarity, tone, no unsupported claims, industry-agnostic | Signed checklist stored with the run id |
| DR-6 | Arabic or other RTL source | Generate and open | Correct direction, no mojibake | Visual check plus bidi test green |
| DR-7 | Review links shared to a colleague | Open | Right content and right access | Content equal; access rule applies |

**Exists today.** `app/backend/test/c32ReviewText.test.js`, `app/backend/test/c33DocLeak.test.js`, `app/backend/test/reviewFigures.test.js`, `app/backend/test/reviewLinkCases.test.js`, `app/backend/test/strategyPdf.test.js`, `app/agent/tests/unit/rc13_strategy_pdf_test.py`, `app/agent/tests/unit/v181_readme_export_columns_test.py`, `app/agent/tests/unit/v165_review_dashboard_test.py`, `app/frontend/test/c27xDocx.test.mjs`, `app/frontend/test/ui/review.ui.test.mjs`, `app/frontend/test/ui/reviewBidi.ui.test.mjs`, `app/agent/agent/app_shell/web/test/review.test.mjs`, `app/agent/tests/unit/v180_arabic_bidi_test.py`, `app/agent/tests/unit/v218_review_fixes_test.py`.

**Gap.** Format and layout are tested. No scripted cross-artifact reconciliation (DR-2), no scan of the finished docs from a real run (DR-3), and no recorded human review checklist (DR-5).

**Automation.** DR-2, DR-3, DR-4 become one "run auditor" script (A+ in `app/agent/tests`, run as part of the use-case audit skill on a live run). DR-1, DR-5, DR-6 are M. Effort M.

---

## 9. Rollback

**Risk.** A bad release cannot be backed out, or backing out destroys data or leaves the App half-old, half-new.

| Id | Setup | Steps | Expected | Pass criterion |
|---|---|---|---|---|
| RB-1 | Upgrade N to N+1, then install N again | Downgrade with the pinned N installer | App on N, data readable | Version N; old and new runs open; or a documented refusal that changes nothing |
| RB-2 | Tables migrated additively by N+1 | Run on N after downgrade | N ignores new columns | Run succeeds; no write error |
| RB-3 | Installer fails midway (kill network, full disk) | Rerun the same installer | Resumes or restarts cleanly | End state equals a clean install; no duplicate objects |
| RB-4 | Bad pre-release | Pull "latest" mark | Installer still pinned to tag; users on prior release unaffected | Release check downloads the previous tag with sha256 match |
| RB-5 | Rollback runbook | Follow it on a scratch workspace | Steps work as written | Runbook executed by a person who did not write it |

**Exists today.** Release integrity: `app/installer/test/test_release.py`, `app/installer/test/test_local_files.py`, `.github/workflows/release-build.yml`. No downgrade test.

**Gap.** Full. Rollback is undefined as a supported path. Decide the policy first (forward-only additive schema plus reinstall of N is the cheapest consistent policy), then test it.

**Automation.** RB-3 extends `app/installer/test` with fault injection (A+). RB-1, RB-2, RB-4, RB-5 are L/M. Effort M.

---

## 10. Additional areas

### 10.1 Data privacy and least privilege of the App's service principal

**Risk.** The App's identity holds more rights than needed, or data read for one user reaches another.

| Id | Steps | Pass criterion |
|---|---|---|
| PV-1 | Dump the service principal's effective grants after install and after a run | Equal to the documented allow-list; no ALL PRIVILEGES, no metastore admin, no account admin |
| PV-2 | Run on source catalogs the user did not name | Zero reads outside the named scope (query history audit) |
| PV-3 | Sample values sent to the model | Only what the user's data-filter and preview settings allow; PII columns excluded when the user excludes them |
| PV-4 | Outputs written | Granted only to the requester and named viewers |
| PV-5 | Uninstall | All grants Inspire added are revoked (ties to UI-3) |

Exists: `app/backend/test/inspireSpGrants.test.js`, `app/backend/test/grantScope.test.js`, `app/backend/test/sourceGrantLevels.test.js`, `app/backend/test/sec01_at4_table_level_grants.test.js`, `app/installer/test/test_sec01_at2_static_grants.py`, `app/installer/test/test_sec02_at1_catalog_manage.py`, `app/installer/test/test_rc3_01_settable_scopes.py`, `app/agent/tests/unit/rfa_grant_scope_test.py`, `app/agent/tests/unit/v149_scope_grant_test.py`, `app/agent/tests/unit/v161_preview_sample_test.py`, `app/docs/AUTH_AND_UC_ARCHITECTURE.md`. Gap: grants are asserted as strings, never compared with the live effective grants (PV-1) and no audit of reads (PV-2). Automation: L script comparing live grants to the allow-list file, A+ for the allow-list parse. Effort M.

### 10.2 Cost guardrails

**Risk.** A large run or a loop burns model and compute spend without limit.

| Id | Steps | Pass criterion |
|---|---|---|
| CG-1 | Set the run time budget; exceed it | Run stops and says partial (see LG-2) |
| CG-2 | Read the usage report after a run | Tokens and statements per run match the tagged usage view within a stated tolerance |
| CG-3 | Failed batch retry storm | Retries bounded (count in settings) and logged |
| CG-4 | Estimate shown before Start | Estimate within a stated factor of actual on a live run |
| CG-5 | Abandoned run (tab closed) | Job ends by its own limit |

Exists: `app/agent/tests/unit/c43_budget_test.py`, `app/agent/tests/unit/a04_budget_reset_test.py`, `app/agent/tests/unit/v103_b12_subdomain_budget_test.py`, `app/agent/tests/unit/v162_admin_usage_test.py`, `app/agent/tests/unit/v263_usage_report_tags_test.py`, `app/backend/test/c38d02ClassifyBudget.test.js`, `app/docs/inspire_usage_report.sql`. Gap: no estimate-versus-actual check, no hard spend ceiling. Automation: CG-2, CG-3 A (existing files); CG-4 L. Effort S to M.

### 10.3 Observability and logs

**Risk.** An operator cannot tell why a run failed or whether it is alive; logs leak secrets or flood.

| Id | Steps | Pass criterion |
|---|---|---|
| OB-1 | Kill a run at each stage | The last emitting stage is named in the log and the session row |
| OB-2 | Quiet period (long LLM call) | Heartbeat or life-cycle state distinguishes "quiet" from "hung" |
| OB-3 | Log size over a 600-use-case run | Under cap; no per-row spam (noise test) |
| OB-4 | Every error shown to a user | Has a plain sentence, a cause, a next step; raw stack only in the log |
| OB-5 | Log redaction | See SE-4 |

Exists: `app/agent/tests/unit/v148_run_log_test.py`, `app/agent/tests/unit/v168_run_log_readers_test.py`, `app/agent/tests/unit/v130_log_noise_test.py`, `app/agent/tests/unit/v130_ailogs_test.py`, `app/agent/tests/unit/c35_steplog_test.py`, `app/agent/tests/unit/v107_b18_setup_logging_harden_test.py`, `app/backend/test/runLogRead.test.js`, `app/frontend/test/ui/monitorLog.ui.test.mjs`. Gap: no stage-kill drill (OB-1), no hung versus quiet check. Automation: OB-1 A+ (fake Spark raising at each stage), OB-2 L. Effort M.

### 10.4 Failure recovery mid-run

**Risk.** Model, warehouse, network or cluster failure in the middle of a long run loses work or produces a silent partial result.

| Id | Steps | Pass criterion |
|---|---|---|
| FR-1 | Fail the model endpoint for N minutes mid-run | Run retries then ends FAILED or partial with the stage named; finished work kept |
| FR-2 | Cancel mid-run | Cancel trail written; outputs of finished parts consistent; no job left RUNNING |
| FR-3 | Warehouse restarts mid-run | Statements retried; no duplicate rows |
| FR-4 | Rerun after failure | Resumes or reuses finished work, or starts clean with no duplicates |
| FR-5 | Run killed by the platform (OOM, timeout) | Session row not left "running" forever |

Exists: `app/agent/tests/unit/p57_cancel_trail_test.py`, `app/agent/tests/unit/v190_progress_and_recovery_test.py`, `app/agent/tests/unit/c37_artifacts_retry_test.py`, `app/agent/tests/unit/v121_retry_and_dedup_test.py`, `app/backend/test/runCancelCheck.test.js`, `app/backend/test/happyPathStops.test.js`, `app/frontend/test/ui/implementRetryProgress.ui.test.mjs`. Gap: injected faults are unit-level. No live fault drill; FR-5 (stale "running") unproven. Automation: FR-1, FR-3 A+ with fault injection; FR-2, FR-4, FR-5 L. Effort M.

### 10.5 Accessibility

**Risk.** Keyboard-only and screen-reader users cannot complete the flow; contrast fails.

| Id | Steps | Pass criterion |
|---|---|---|
| AX-1 | Automated audit (axe) on each main page and dialog | Zero serious or critical violations |
| AX-2 | Keyboard-only walk of the Build wizard and review | Every action reachable, visible focus, no trap; Esc closes dialogs |
| AX-3 | Screen reader pass (one reader) on the core flow | Labels and live regions announce progress and errors |
| AX-4 | Contrast, reduced motion, 200% text | Contrast meets WCAG AA; no information by color alone |

Exists: `app/agent/agent/app_shell/web/test/contrast.test.mjs`, `app/agent/agent/app_shell/web/test/focus.test.mjs`, `app/agent/agent/app_shell/web/test/focusJourney.test.mjs`, `app/backend/test/themeContrast.test.js`, `app/frontend/test/req508L1DesignTokens.test.mjs`. Gap: focus and contrast only in the shell; no axe audit, no wizard keyboard walk, no screen reader pass. Automation: AX-1, AX-2 A+ in `app/frontend/test/ui` (add axe-core as a dev dependency, a lockfile-registry check applies); AX-3 M. Effort M.

### 10.6 Localisation and RTL

**Risk.** Non-English or right-to-left data and users get broken layout, mixed direction, or untranslated errors.

| Id | Steps | Pass criterion |
|---|---|---|
| LX-1 | Source with Arabic or Hebrew names and comments | Review, docs and dialogs render with correct direction; mixed text isolates properly |
| LX-2 | CJK and accented names, long names, emoji | No clipping or mojibake; sorts and filters work |
| LX-3 | Locale formats (numbers, dates, currency) | Value-at-stake shows the chosen currency and separators consistently across UI and docs |
| LX-4 | Output language directive | Documents follow the user's stated language; user-named items verbatim |

Exists: `app/frontend/test/ui/reviewBidi.ui.test.mjs`, `app/frontend/test/req526d_rtlCover.test.mjs`, `app/agent/agent/app_shell/web/test/bidi.test.mjs`, `app/agent/tests/unit/v180_arabic_bidi_test.py`, `app/backend/test/fxRates.test.js`, `app/backend/test/currencyRatesNoColumn.test.js`. Gap: RTL covered in the review; not in the wizard, dialogs, or docs. No CJK case. Automation: A+ extending `reviewBidi.ui.test.mjs` fixtures; LX-4 L. Effort S to M.

### 10.7 Performance budgets

**Risk.** No stated numbers means regressions go unnoticed.

Proposed budgets (confirm with the owner before they gate anything): home page interactive under 3 s on a warm App; review of 600 rows first paint under 2 s and filter response under 300 ms; wizard step change under 200 ms; log poll payload bounded; run overhead (non-model time) tracked per release; document download of 600 entries under 30 s.

| Id | Steps | Pass criterion |
|---|---|---|
| PF-1 | Playwright timing on home, review (600), wizard | Within budget on the CI runner x a stated slack factor |
| PF-2 | Bundle size check | Under the recorded limit (zip budget exists) |
| PF-3 | Run wall-clock and statement count per 100 use cases, recorded per release | Within 20% of the prior release, or the change is explained |

Exists: `app/agent/agent/app_shell/web/test/performance.test.mjs` (the Performance feature of the shell, not a page timing budget), `app/backend/test/c43ZipBudget.test.js`, `app/agent/tests/scripts/critical_path_report.py`, `.github/python-unit-seconds.json`. Gap: no UI timing budget, no per-release run baseline. Automation: PF-1, PF-2 A+; PF-3 L. Effort M.

### 10.8 Supply chain and release integrity

Exists: `app/installer/test/test_release.py`, `.github/workflows/release-build.yml`, `app/backend/test/lockfileRegistry.test.js`. Gap: no scheduled advisory scan, no check that the published `manifest.json` hashes match the downloaded files from a clean machine (the release check in CLAUDE.md section 4 is manual). Automation: a scheduled CI job and a release-check script (A+). Effort S.

### 10.9 Data-quality and model drift

**Risk.** A model or prompt change quietly lowers use-case quality.

Test: keep a fixed neutral benchmark (`app/agent/tests/regression/bench6`) and score each release against stored reference keys; fail on a drop beyond a threshold. Exists: `app/agent/tests/regression/bench6/manifest.json`, `app/agent/tests/regression/reference`, `app/agent/tests/unit/v120_elite_run_smoke_test.py`, `app/agent/tests/unit/v120_run_offline_smoke_test.py`. Gap: offline smoke exists; no live scored benchmark per release. Effort M.

---

## 11. Prioritised list

Effort per the scale at the top (S under 1 day, M 1 to 3, L 3 to 8).

### Must-have before GA

| # | Item | Cases | Effort |
|---|---|---|---|
| 1 | Live upgrade drill with data from the previous release, incl. job-running refusal and installer fault injection | UP-1, UP-2, UP-3, UP-5, UP-7, RB-3 | M |
| 2 | Live walk as a real non-admin user, plus the route x identity authorization matrix | NA-1 to NA-7, SE-3 | M |
| 3 | Full uninstall and reinstall with object inventory diff | UI-3, UI-4, UI-5, PV-5 | M |
| 4 | Service principal least-privilege check against the allow-list, and read-scope audit | PV-1, PV-2, PV-4 | M |
| 5 | One live large run (550+ use cases) per release, with label, count and size reconciliation | LG-1, LG-2, LG-4, LG-6, DR-2 | L |
| 6 | Security tests: hostile names, hostile model output rendering, secret scan of a live run, path traversal, dependency advisories in CI | SE-1, SE-2, SE-4, SE-5, SE-6 | L |
| 7 | Mid-run failure drills (model down, cancel, stale running row) | FR-1, FR-2, FR-5, OB-1 | M |
| 8 | Document reconciliation and leak audit on a real run, and the owner's review checklist signed | DR-2 to DR-5 | M |
| 9 | Rollback policy decided and runbook rehearsed | RB-1, RB-2, RB-5 | M |
| 10 | Two live concurrent runs plus polling-load bound | CC-1, CC-3, CC-5, CC-6 | M |
| 11 | Cost guardrails: time budget label, retry bound, estimate versus actual | CG-1 to CG-4 | S to M |

Must-have subtotal: about 25 to 35 person-days. Much of it is one reusable asset: a scripted live drill harness (inventory, grants dump, schema diff, run auditor) that the coordinator runs each release.

### Nice-to-have (schedule after GA, or before if capacity)

| # | Item | Cases | Effort |
|---|---|---|---|
| 12 | Firefox and WebKit nightly, extra viewports, zoom, throttling | BR-1 to BR-5 | M |
| 13 | Axe audit and keyboard walk of wizard and review; one screen reader pass | AX-1 to AX-4 | M |
| 14 | RTL and CJK beyond the review (wizard, dialogs, docs), locale formats | LX-1 to LX-4 | S to M |
| 15 | UI timing budgets and per-release run baseline | PF-1 to PF-3 | M |
| 16 | Prompt injection from metadata | SE-9 | S |
| 17 | Live scored quality benchmark per release | 10.9 | M |
| 18 | Skip-version upgrade and downgrade support | UP-4, RB-1 | M |
| 19 | Scheduled advisory scan and scripted release check | 10.8 | S |
| 20 | External security review | section 6 | M (external) |

Nice-to-have subtotal: about 15 to 20 person-days.

### Suggested order

1. Build the live drill harness (items 1, 3, 4 share it).
2. Items 2 and 6 in parallel (both are test-code work, no live dependency except the non-admin walk).
3. Large run (5) overnight once the harness exists; 7 and 10 on the same scratch workspace.
4. Documents (8), cost (11), rollback (9) last, since they depend on a good large run output.

Open decisions for the owner: the rollback policy (forward-only versus supported downgrade), the performance budgets in 10.7, and the supported upgrade window (N-1 only, or N-2).
