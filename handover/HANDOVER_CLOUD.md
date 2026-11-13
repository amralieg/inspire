# Inspire handover for a cloud agent, 2026-11-13 (updated 11:35 GMT)

You are the new Inspire coordinator. Assume nothing exists on any local machine. Everything you need is in two GitHub repos:

- `amralieg/inspire` (public): the product. Branch `dev` holds all work. `main` moves only when Amr accepts a release.
- `amralieg/inspire-ops` (private): this repo. Rules, memory, ledger, Amr's prompt inbox, release tools and notes, walk scripts.

The previous coordinator ran on Amr's Mac and stopped every agent at Amr's request. Its full notes are in `handover/HANDOVER_2026-11-13.md`; this file is the cloud version. Where they disagree, this file wins.

## 0. Setup checklist (do this first)

1. Clone both repos: `git clone https://github.com/amralieg/inspire` and `git clone https://github.com/amralieg/inspire-ops`.
2. Read, in order: `inspire-ops/rules/CLAUDE_global.md` (Amr's global rules), `inspire-ops/rules/CLAUDE_inspire_repo.md` (repo rules: §9 live monitoring, §10 audit, §11 install only through the workspace installer, §11a every release installs its own tag, §11b push straight to dev, never to main), `inspire-ops/memory/MEMORY.md` and its files, `inspire-ops/ledger/requirements_ledger.md`.
3. Credentials you need (ask Amr if you do not have them; never write tokens into any repo):
   - GitHub as `amralieg` with push to `amralieg/inspire` and `amralieg/inspire-ops`, and release write on `amralieg/inspire`.
   - Databricks workspace "my-uae": host `<MY_UAE_HOST>` (Azure). Name the CLI profile `my-uae` to match the scripts.
   - Optional: logfood (billing and query history: `main.centralized_system_tables`, see memory).
4. Ledger discipline (rules §20): append every new ask from Amr as a REQ row in `ledger/requirements_ledger.md` before other work, and push this repo after each change. On the Mac, the inbox was filled by a hook; in the cloud, add Amr's messages to `ledger/inbox.jsonl` yourself.
5. The rule files mention Mac-only items (the ~/claude paths, `ui_slot.sh` and `py_slot.sh` load slots, the crash guard, the Semunity coordinator, the pre-push secret-scan hook that took 30 minutes for new branches, "open in external browser"). They do not apply in the cloud: run tests directly, size parallelism to your machine, and send Amr URLs to open himself. The rest of the rules apply as written.

## 1. State (verified 08:55 GMT)

| Item | State |
|---|---|
| `amralieg/inspire` dev | `1a6a6e12f` = the v1.5.3-rc.1 squash (parent `44e1a77bc` = rc.0). It holds every rc.1 change; the local integration branches (rc13/*) were never pushed and are not needed. |
| Release | `v1.5.3-rc.1` published 2026-11-13 08:52:36 GMT as a pre-release (not latest; main untouched). Release files: `inspire_installer.py`, `inspire-app.zip`, `inspire-assets.tar` (414,668,800 bytes), `manifest.json`. |
| Not verified after publish | Downloading each file through `releases/download/v1.5.3-rc.1/`, sha256 against `manifest.json`, and the `RELEASE_TAG` stamp in `inspire_installer.py` (must be `v1.5.3-rc.1`). |
| Install | rc.1 is NOT installed anywhere. Test Apps on my-uae still run rc.0: `inspire-kinds-rc7` (https://inspire-kinds-rc7-3642885996758754.14.azure.databricksapps.com) and `inspire-cust-rehearsal` (https://inspire-cust-rehearsal-3642885996758754.14.azure.databricksapps.com; Inspire catalog `inspire_01`, warehouse `0ece1cdc84e98661`). |
| Protected | `inspire-kinds` is Amr's demo App (v1.5.1), listed in `protected_apps`. Never install on it, never edit `protected_apps`. |
| Jobs | 0 active Databricks jobs at 08:55. |
| Grants run at 07:31 (Amr asked) | MVP App `inspire-customer-fraud-v2` (principal `b936cd52-d653-4ed4-9f3a-1038ef438c5b`) and `inspire-customer-fraud` (principal `712d7c96-6ab6-4b0c-ac4e-575f9ba253d8`): USE CATALOG `inspire_01`, USE SCHEMA `inspire_01._inspire`, SELECT on `inspire_01._inspire.inspire_kinds_rc7__inspire_sales_transactions__n01_u02__implement_scope`. All succeeded. |
| Local work not on GitHub | Archived in this repo: release `archive-2026-11-13` (git bundle of 89 local branches, 236 commits, plus uncommitted patches of 15 worktrees); see `archive/README.md`. All rc.1 work is already on dev. |
| Ledger | features 22 of 115 DONE (DEV 50, BUILDING 33, OPEN 4, BLOCKED 5, VERIFY 1); bugs 1 of 38 DONE (DEV 24, BUILDING 6, OPEN 6, BLOCKED 1). |

Amr's goal, verbatim: "I want an rc that runs without a blocker on customer environments". He met a customer at 09:00 GMT on 2026-11-13; rc.1 was not installed before it.

## 1a. Exactly where the previous coordinator left off

Timeline of the last steps, all GMT on 2026-11-13:

| Time | What happened |
|---|---|
| 08:45 to 08:48 | Final regression on the integration head `f6d9ed597` came back green (numbers in section 3). |
| 08:49 | The coordinator sent the release agent "PUBLISH". |
| about 08:50 | The release agent pushed the squash commit `1a6a6e12f` to `amralieg/inspire` dev (fast-forward from `44e1a77bc`). |
| 08:52:36 | The release agent published `v1.5.3-rc.1` as a pre-release targeting `1a6a6e12f`. |
| 08:53 | Amr said "stop everything". The coordinator stopped every agent, including the release agent, before its post-publish checks and before any install. |
| 08:55 | State verified: 0 active jobs on my-uae; both test Apps still on rc.0 (last deployments 2026-11-12 23:35 and 23:54). |
| 09:00 to 11:30 | Only handover work after that: this repo, the archive, and the messages to Semunity. No product code, release or workspace change was made after 08:53. |

**The very next action is section 2, step 1: verify the published `v1.5.3-rc.1` release.** Nothing after the publish has been done.

## 1b. Everything that was pushed to GitHub, and what each item does

### In `amralieg/inspire` (public)

| Item | What it is | What it does |
|---|---|---|
| Branch `dev` at `1a6a6e12f` | One squash commit on top of `44e1a77bc` (rc.0): 165 files changed, +4,904 / -912. Its tree equals the tested integration head `f6d9ed597`. | The whole of v1.5.3-rc.1: every REQ in section 3 (REQ-128, 129, 131, 137 to 150, 152). The message lists the REQs and ends with the Isaac co-author line. Leak scan 0. |
| Release `v1.5.3-rc.1` | Pre-release, published 08:52:36, targets `1a6a6e12f`. Not marked latest: latest is still `v1.4.0`. `main` is untouched. | The customer install package for rc.1. Its 4 files are described below. |
| `inspire_installer.py` (31,347 bytes) | The single file a customer imports into a workspace folder and runs | Stamped with `RELEASE_TAG` (expected `v1.5.3-rc.1`, not verified yet). It downloads only this release's files from `releases/download/v1.5.3-rc.1/`, checks each sha256 against `manifest.json`, grants the App's service principal read on the chosen catalogs, installs the App and the agent, and writes the env that skips the setup wizard. It refuses files from any other version (memory: installer pins its own release). |
| `inspire-app.zip` (9,078,160 bytes) | The Databricks App bundle with the agent notebooks inside | Deployed by the installer as the Inspire App |
| `inspire-assets.tar` (414,668,800 bytes) | Pinned run-time assets: Python wheels and both CPU builds (aarch64, x86_64) of every command-line tool, plus the app_shell build | Installed under `/Workspace/Shared/inspire-ai/assets/<version>/`, so runs need no pip or npm. Built through the pip index mirror, because pypi.org answered 503 at 07:50. |
| `manifest.json` (9,844 bytes) | Version, size and sha256 of every file and of each file's parts | The installer and `release.py check` verify against it |

### In `amralieg/inspire-ops` (private, this repo)

| Commit or release | What it adds |
|---|---|
| `024fb3cc2` (first commit) | `README.md` (folder map, placeholder legend); `handover/` (this file, `STARTER_PROMPT.md`, the original Mac handover); `ledger/` (`requirements_ledger.md`, `inbox.jsonl` with the 177 prompts Amr typed in Inspire sessions, `heartbeat_counts.py`, `log_prompt.py`); `rules/` (both CLAUDE.md files); `memory/`; `release/tools/` (`leak_scan.py`, `local_check.py`, `net_wait.py`, `net_watch.py`, install settings `settings_*.json`); `release/notes/` (`release_notes_v153rc1.md`, `release_rc1_plan.md`, earlier notes, `landings.log`, `rc11_lanes.md`); `slots/` (the Mac's test-slot wrappers, reference only); `kwalk/` (walk scripts and notes). Real emails, workspace hosts and Mac paths are replaced by placeholders (see README). |
| `3f1948c` | `archive/README.md` (what the archive holds and how to restore it) and `archive/branches_table.md` (every archived branch with tip SHA, unpushed commit count, date, subject); this file's archive row in section 1 |
| Release `archive-2026-11-13` | `inspire-unpushed-branches.bundle` (171,162,455 bytes): a git bundle of the 89 local branches of `amralieg/inspire` that had commits on no remote, 236 commits, secret-scanned with the Databricks gitleaks config, 0 leaks. `worktree-patches.tgz` (6,939,400 bytes): the uncommitted changes of 15 local worktrees, one `git diff --binary HEAD` patch each, named `<worktree>__on_<base sha>.patch`. `stash0.patch`: the one git stash (WIP on `b2/combo-local`). All secret-scanned: 0 leaks. |
| This commit | Sections 1a and 1b of this file |

Archive notes:
- You do not need the archive for rc.1; its rc13/* branches are already in dev.
- Check the older branches before rebuilding features the ledger calls "not on dev" (REQ-006, 069, 080 to 083).
- `rc13/run-as-person` is the per-person jobs design Amr rejected (REQ-127, OUT). Do not land it.
- Never push archived branches to the public repo without a per-branch leak scan.

### Outside GitHub (Databricks workspace my-uae), done by hand

| What | Where |
|---|---|
| 6 grants (07:31, at Amr's request) | Listed in section 1. They let 2 rc.0-built MVP Apps read their Data Filters scope view. rc.1 makes builds grant this access themselves (REQ-150). |

### Not uploaded anywhere (Mac only, not needed)

- Walk screenshots under the Mac's `kwalk/runs/`, and the 131 MB local audit folder.
- Scratch files in the Mac clone: `app_mvp_logs.txt`, `ub.json`, empty `rc7_fix-*` files, `.isaac/config.json`.
- The worktree `base-hb`: a broken sparse checkout, deletions only.

## 2. Next steps, in order

1. Verify the published release: `python3 app/installer/release.py check --tag v1.5.3-rc.1` and `python3 app/agent/release/rc_release.py check --tag v1.5.3-rc.1` in `amralieg/inspire` (read both first). Confirm files, sha256, tag links, RELEASE_TAG.
2. Install rc.1 the customer way on `inspire-kinds-rc7` and `inspire-cust-rehearsal`: `app/agent/release/rc_install.py --online` with a settings file shaped like `inspire-ops/release/tools/settings_v153rc0.json` (update tag and Apps), NO `--tag-links`, NO release key. `app/agent/release/kinds_rc.sh` step 7 hardcodes `--tag-links`, so do not use it for this step. Before each install confirm no job started by that App's service principal is running. Verify per App: `GET <app>/api/defaults` returns `envSkipsSetupWizard: true` (with a workspace OAuth token), defaults 200, agentVersion, server build equals the release build, landing equals the build, isolation diff clean. The exact command list is in `inspire-ops/release/notes/release_rc1_plan.md`.
3. Tell Amr in one line: installed, the 2 URLs, what to test.
4. Live walk (repo rules §9, §10), with Playwright in a headless browser (scripts in `inspire-ops/kwalk/`, shared helpers in `lib.mjs`; use Meta+A or select-all via `fill('')`, never Control+A, which moves the cursor on macOS and produced the joined name in REQ-144):
   - Journey on `inspire-cust-rehearsal` (`kwalk/rc1_w2_walk.mjs --app <url>`, not run yet, selectors are guesses): fresh home page has no "Session table not found" (REQ-139); Launch picker picks one table with no schema or catalog chips left (REQ-140); Data Filters Row Groups on `product = Tokyo Tidbits`, label ticked; PDF and Excel ticked by default; Discover; Monitor shows no grant banner (REQ-138); any permission refusal shows Permission Required with copyable SQL; names carry "Tokyo Tidbits"; count labels are true (REQ-146); rename stores exactly the typed name (REQ-144); the Build drawer stays closed on page load and opens on Show progress or a build start without taking focus (REQ-143); card buttons do not overlap (REQ-145); the Build wizard folds, 9 steps with the App on, Money at stake pre-filled with a currency picker (REQ-141, 142).
   - MVP proof on `inspire-kinds-rc7` (probe `kwalk/rc1_w1_probe.mjs <url>`): from session `1794527946426377872` ("Walk v153 E2E", data in catalog `inspire_kinds_rc7`, Data Filters Tokyo Tidbits) build 2 MVPs at once: N01-U01 "Eliminate Mismatched Sales Records ..." (its rule finds 0 mismatches; it must now publish with the zero-result panel, REQ-147) and N01-U02 (its Genie Agent failed on rc.0 with "Invalid export proto: data_sources.tables must be sorted", REQ-148). Check: the App publishes; the MVP App reads its data with no manual grant (REQ-150); Ask answers, including with no Genie space (REQ-152); the Genie Agent builds; Lakebase is set up or Permission Required shows the exact GRANT (REQ-149). Builds take 60 to 110 minutes (REQ-120).
   - Reading Inspire tables: Amr's CLI user has no SELECT on `inspire_01._inspire.*` (service-principal owned). Read through the App's own routes in its browser session: `/api/inspire/usecases`, `/api/inspire/steps`, `/api/inspire/implement/status`.
5. Write the validation report and the model-quality audit (repo rules §9.6, §10.7) into `inspire-ops` (for example `audit/rc1/`), fill the validation table in `release/notes/release_notes_v153rc1.md`, and update the ledger (a REQ is DONE only with a SHA on dev, green tests and a live walk).
6. Then Release B (rc.2): the old candidate `55e28f237` (Amr: "EVERYTHING else in another release") must be rebased onto the new dev, tested, and shown to Amr.

## 3. What rc.1 contains (dev 1a6a6e12f)

Gates on the final integration head (same tree as dev): browser shards 253/254 (the one red, "the Build progress box scrolls Genie's messages ...", passed alone twice: load timing), 213/213, 228/228, 211/211; backend 2173/2174, 0 fail; app_shell web 1058/1058 (dev before: 1046/1046); askgenie + genieGate 23/23; gating + v152 Python 36/36; embed pins match; notebook copies identical; leak scan 0; release build A and C identical by sha256; local_check PASS. The agent version constant stays `v1.5.3` (release.py rejects `-rc.1`).

| REQ | Change |
|---|---|
| 128 | metric views hidden |
| 129 | Data Filter label at generation |
| 131, 137, 138 | Permission Required dialog for every refusal through one mapper (PM_ERROR, permissionBus, PermissionHost); no access banners; inherited-grant probe; checks that already show a grant inline pass `raise: false`; Discover success notice removed |
| Amr's rule (2026-11-13 00:04) | "when you fail for permission, you show a dialog with SQL grant command and ask user to pass it on to the workspace admin": the Build page opens Permission Required once per distinct grant list on failure, closeable, See the grant reopens it; Check again raises only on a grant action |
| 139, 140 | fresh-install home empty state; table-only Launch pick |
| 141 | Money at stake: two columns (radios left of labels; calculation panel with column pickers and a worked example), folding parts, default rule from the use case's value text column else the amount column else 1 USD, ISO currency picker (rates only with more than one currency), editable dropdowns, "Closed periods" dropdown with a plain sentence; currency rates read once |
| 142 | Build wizard in folding sections (first open; a section's Next validates, folds, opens the next), "Who uses the App and storage" merged, "Run it" removed, schedule in First run (default Daily; a rebuild keeps only the schedule in First run), 9 steps with the App on (cap 10); plus product fixes found by tests: Back to Summary, Records 0 refusal, the footer opens the field to fix, the Data readiness count on the first Next, folded Source tables and Table filters lines open the Data panel, the App tile grant panel and the App block read one refusal source (`appAccessRefusalOf`) |
| 143 | Genie progress overlays the page; does not open by itself on page load; opens on Show progress, a building card's progress, or a build start; a build-start open takes no focus |
| 144 | the rename box selects the old name on open |
| 145 | card header buttons have equal widths and wrap |
| 146 | "N use cases meet the quality bar" label |
| 147 | a zero-exception run creates an empty results table and passes the written-key check; an all-zero chart is accepted only when the unfiltered rule also finds nothing; zero-result panel "No matching records found in this data"; cut-off sentence "Reads rows dated before <day>; rows on <day> are left out because that day may be incomplete" stored with the summary even when the AI reply is empty |
| 148 | one Genie space sorter `genie_sorted_tables` (tables, metric views, column configs, questions, instructions, sql, joins), applied at every send in `_implement_api` and at the end of `normalize_genie_space`; root cause: `scope_genie_space` swapped in the scope view without re-sorting |
| 149 | Lakebase: the schema is created only if missing; any Postgres permission refusal maps to the exact GRANT; fallback text "Ask the Lakebase project owner to run <statement>, then build the App again to switch it to Lakebase"; Permission Required carries it |
| 150 | the build grants the new MVP App's principal USE SCHEMA and SELECT on its scope views (USE CATALOG skipped when account users hold it); failed grants become structured Permission Required entries, also on failed builds; "No access" is listed once per object (`refusal_details`) |
| 152 | the App's own agent answers without a Genie space; Ask is off only with neither; App info never calls a model (cache only); a cold cache uses the agentStatus answer |

## 4. Known gaps in rc.1 (carry them)

| # | Gap | Severity |
|---|---|---|
| 1 | Nothing is proven live yet; 142, 147, 148, 149, 150, 152 are tested only by unit and UI tests | High |
| 2 | Release files, tag links and RELEASE_TAG not verified after publish | High |
| 3 | After Check again, Permission Required opens a second time because the re-check returns a new grant list | Medium |
| 4 | Going Back in the wizard may not re-run the Result table write check | Medium |
| 5 | A build started from the wizard's "Start Use Case MVP" opening the drawer has no test (only Build Now) | Medium |
| 6 | Lakebase caller branch in `_implement_app_lakebase` untested; a non-owner's first build still needs the owner's GRANT | Medium |
| 7 | Zero-result panel shows no "N rows checked"; its rule line is the decision-list hint | Medium |
| 8 | The cut-off sentence shows only where the stored summary is read; no counts of rows left out | Medium |
| 9 | REQ-155: old builds keep joined names inside their generated `genie_instruction` (rehearsal session 1794530122606703466, N01-U02 v2); the stored name and the v2 spec name are clean; the source of the joined card heading Amr saw at 08:15 is not confirmed | Medium |
| 10 | That build reads "MVP built, results not trusted yet": "Every record has a data quality issue, most often: single transaction in window." (data fit) | Low |
| 11 | `kinds_rc.sh` step 7 hardcodes `--tag-links` | Medium |
| 12 | Under heavy load, access.ui's focus-ring test and start.ui's "See Demo" row flake (both pass alone) | Low |
| 13 | REQ-120: MVP builds take 60 to 110 minutes | Open |

## 5. Pending beyond rc.1

Every non-DONE row is in `ledger/requirements_ledger.md`. Groups:
- Wizard and Measure: REQ-001, 002, 003, 004, 009, 013, 089, 090, 102, 103, 141, 142.
- Data Filters and scope: REQ-021, 022, 100, 122, 124, 125, 126, 128, 129, 130.
- Permissions and access: REQ-037 to 042, 131, 137, 138, 149, 150, 153.
- Genie and agent: REQ-028, 029, 030, 043, 044, 053, 152.
- MVP App: REQ-005, 008, 017, 019, 045 to 049, 051, 052, 057, 058, 061 to 065, 085, 086, 092, 110, 111, 147, 148.
- Value: REQ-024, 025, 067 (VERIFY), 078, 096, 116.
- Start and Build pages: REQ-011, 012, 014, 091, 093, 094, 095, 097, 099, 104, 105, 139, 140, 143 to 146.
- Strategy documents: REQ-076, 077.
- Work said to exist outside dev (from Cursor sessions): REQ-006, 069, 080, 081, 082, 083.
- Ops and process: REQ-031, 032, 034, 035, 066, 070, 071 (BLOCKED: LEAK_SCAN_PY repo secret for CI), 072, 073 (BLOCKED: clean up the 17 old MVP Apps, Amr chose option A), 074, 079, 087, 088, 101, 106, 108, 112 and 113 (BLOCKED: deploy on logfood), 114, 115, 118, 120, 123, 134, 136, 151, 154, 155.

## 6. How to work

- Push to `amralieg/inspire` dev only, with the leak scan chained before the push (`python3 -I inspire-ops/release/tools/leak_scan.py <repo> origin/dev && git push origin dev`). Never push this repo's contents (rules, ledger, names) to the public repo; the repo CLAUDE.md is local-only there.
- Commit messages start with `agent:`, `test:`, `infra:`, `docs:` or `chore:` and end with `Co-authored-by: Isaac <<ISAAC_NOREPLY>>`.
- Every change to the agent notebook: keep `app/dbx_inspire_ai_agent.ipynb` byte-identical to `app/agent/agent/dbx_inspire_ai_agent.ipynb`, every code cell parses, run `node app/scripts/bundle-agent-notebook.mjs`; app_shell changes: `embed.py write` then `embed.py check --build`; frontend: `npm run build`, main JS under 1.3 MB.
- A red that passes alone twice is load timing; anything else is fixed at the root cause, and the whole class is swept (rules §3e).
- Builder agents stop when they wait on a background run: run tests in the foreground.
- Amr's reply style: short tables, a RAG icon on every line, numbers with denominators, GMT times from `date -u`, one escalation line, a brutal-honesty score with a misses table. Heartbeat every 15 minutes while work runs: features x of y, bugs x of y, agents working, ETA.
- When Amr asks for a grant or an action, do it; do not wait for a second confirmation (07:30: "why do not you grant the permission").
