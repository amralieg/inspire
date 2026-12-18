# q1253s: REQ-1253 (walk070b R04 double Build press)

- Ledger row (origin/dev 92c9a45ed): a walk BLOCKED report. R01-R03 PASS; R04 (double Build press) could not run because it needs a finished Discover session. It records no product defect.
- Earlier attempts: no commit names REQ-1253. No origin/scratch/c98_q1253 branch exists.
- Code guard already on dev: app/frontend/test/ui/w55Concurrency.ui.test.mjs "a double Build from two tabs of one person starts one build" (REQ-806; stabilised in 919e938ae). It asserts answers [200, 409] and at most one jobs/run-now. Not re-run here: the UI tests need `vite` (no node_modules on this worker); full CI runs on serverless.
- No code change made: no defect found, so no fail-first test applies.
- Live proof: scratch App inspire-c98-q1253 on my-uae, dry-run release v1.6.2-rc.9 (built from dev c433ec946), warehouse 0ece1cdc84e98661, catalog inspire_walk_uae2. Files uploaded, installer job submitted: run 757401330294126. Created so far (D-33 cleanup due): workspace folder /Users/amr.ali@databricks.com/c98q1253, and the App inspire-c98-q1253 once the installer finishes.

WAITING 757401330294126 my-uae when the installer run succeeds: confirm App inspire-c98-q1253 is up, run a Discover to a finished session (or reuse one), then walk R04 double Build press at 1440x900 and 1280x800, then delete the App, folder and schema (D-33)
