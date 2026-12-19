REQ-796 already satisfied on origin/dev fb6fad74e: fail-first test 50fc76a38 then fix 2481819e0 (CatalogGrid.jsx: Try again beside Request on each no-access grid row; re-checks the read only, never sends). Ledger row still says OPEN with "not in RC2 scope"; the coordinator can close it.
Test evidence: node --test test/ui/c38GridTryAgain.ui.test.mjs on origin/dev fb6fad74e: 4 pass, 0 fail (includes the two REQ-799 rows covering Try again after Request and the still-no-access line). Fail-before is the test commit 50fc76a38 preceding the fix.
Closing grep: grep -n "Try again" app/frontend/src/components/startWizard/CatalogGrid.jsx shows the button on all three grid-row status branches (lines 159, 188, 190).
REQ-796 NOT-WALKABLE fb6fad74e a live walk needs a catalog the walking user cannot read plus a real owner grant; a scratch install has none, and creating a catalog is forbidden by the kit. The passing browser test against the real component is the proof. No App, job, alert, dashboard or Genie space created (D-33: nothing to delete); no install was run.
Not done: no live screenshots at 1440x900 or 1280x800; no code change was needed.
DONE fb6fad74e
