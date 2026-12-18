# q460 result (REQ-460)

Branch scratch/c98_q460 from origin/dev 4b8715de2. No app or agent change was needed.

REQ-460 PASS-ON-DEV b89ceae12 (ancestor of origin/dev; "agent: REQ-460 FX-49 the uninstall dialog names the use cases that share the App, and agreeing uninstalls them too"). Fail-first tests 30f576fe4 (per the ledger row): app/backend/test/implementUninstallShared.test.js (2 pass, 0 fail: with agreement one uninstall version is queued per use case sharing the App; without agreement only the asked use case) and app/frontend/test/ui/implementUninstallShared.ui.test.mjs (2 pass, 0 fail, real browser: the dialog names the use case that shares the App and confirming uninstalls both; an unshared use case has no warning). Both run today on origin/dev 4b8715de2 after npm ci in app/backend and app/frontend.
REQ-460 LIVE-WALK NOT-DONE: a live walk needs an installed scratch App plus two MVPs built into one shared App. Four earlier my-gcp attempts (wksecr1sr1..sr4, REQ-460 FAIL on the Permission Required dialog from a masked/row-filtered fixture table, not on the uninstall dialog) never reached a built MVP, so no live evidence exists on dev. Not started here: install plus two MVP builds on my-aws is a multi-hour chain, and my-aws already has 20+ inspire-c98-* Apps. Next step for a live walk: install origin/dev as inspire-c98-q460 on my-aws, use a plain fixture with no mask or row filter, build two MVPs, run app/scripts/live_walk/walk460.mjs --session <id> --uc <uc id> --others <other title>.
Created: nothing (no App, job, schema or folder), so D-33 has nothing to delete.
Lines added/removed: src 0/0, tests 0/0.

DONE b89ceae12
