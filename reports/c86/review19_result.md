# review19 result (Opus diff review, REQ-E2E-01 rows B05/B06)
Reviewed: code fix 3d0a60bf0 on fix/c93_fixe2e01k (head 28daf469d) against origin/dev 09b029362. Read fixe2e01q_result.md and fixe2e01s_result.md (B04-B06 PASS at 1440x900 and 1280x800, build dev 662f97788, walk runs 244371828555594 and 9555433915557).
VERDICT: CHANGES (1 blocking item, 1 non-blocking item, merge path in item 3)

Checks
- B05 must-fail / must-keep PASS: branch mvpChecks.test.mjs 5 pass 0 fail; on origin/dev the same test fails (ERR_MODULE_NOT_FOUND, mvpChecks.mjs absent), and its oldCheck copy reproduces dev's free-text logic exactly: the old check fails the warned built page and passes a real "No MVP started yet" shell. The new check reads the "Build summary" region (ImplementPage.jsx SummaryBanner) and its titles "No MVP started yet", "Loading the build...", "N building now", "N of M MVPs ready" match the regexes; "Notebook: No data yet" warnings are no longer matched.
- No decided test weakened PASS: only a new test file is added; no existing test touched.
- Pre-push PASS: noCompanyNames 9 pass 0 fail; cmp of the two agent notebooks equal; bundle-agent-notebook.mjs leaves no diff.
- B06 vs spec FAIL: see item 1.
- Merge onto dev: full branch merge CONFLICTS (app/frontend/dist/index.html) and would add 6 reports/ files (C93-REPORTS-ON-DEV). Cherry-pick of 3d0a60bf0 alone onto origin/dev applies cleanly, touches only the 3 live_walk files, and its test passes there (5/0). Scratch only, nothing merged.

Items
1. (blocking) B06 does not match the E2E-01 spec line it quotes: "run MVP->App/dashboard/Genie/alert green". mvpAssetsGreen only requires App Running and Genie Agent Live; dashboard and alert are never required. The walked MVP had Dashboard 0 and Alert 0 (fixe2e01s_result.md), so the B06 PASS does not prove the spec. Fix: B06 also requires a Dashboard tile in a success state (Published) and an Alert tile present and not in an error state (OK, Triggered or Not checked yet; never Check failed or In the trash), FAIL "not green: Dashboard, Alert" when absent; extend mvpChecks.test.mjs with a must-fail fixture of App Running + Genie Live + no dashboard/alert. Expect the live B06 to then FAIL on the current build: that is a real product gap for E2E-01 (MVP builds no dashboard/alert), to be logged as an issue, not hidden.
2. (non-blocking, Medium) B05/B06 read session-wide text: the Build summary counts every MVP of the session and the asset regexes scan the whole body, so with 2+ MVPs "1 of 2 MVPs ready" passes even if the walked --uc is the one not ready. B04 already pins the --uc row, so risk is low for one-UC walks; scope to the --uc card when convenient.
3. Merge path once item 1 is fixed: cherry-pick 3d0a60bf0 plus the item-1 commit only; do not merge fix/c93_fixe2e01k (dist conflict, reports/ interleaved: 74db93986, 65d8e3e115, abc90c1361, af47e931f0, 6603887a4a, 60b0a991e3, 8f54b99fcd, dfe42b99f1, 81effd0b11, 917c9716ac, 76546985c3, 66b6141141, 28daf469da are reports-only).

Created assets: none (review only; no App, job, alert, dashboard or Genie space created).
DONE 170e99aef2
