# cr0995 result (REQ-0995)

REQ-0995 NOT-IN-REPO: no product code path exists. `git log origin/dev --grep REQ-0995` returns no commit (febd13410 is the dev tip checked); the only repo mention is the ledger row (app/docs/requirements/ledger.md, status Done). grep of app/ and inspire_installer.py for the amr-asks script finds no code. The requirement is an agent working rule (run every GRANT, install, workspace and repo step yourself; only a quoted permission-denied or a destructive or outward-facing step goes to amr-asks.sh), and it lives in the global agent rules (section 1 Autonomy, installed from the rules repo), not in Inspire.
No test was added: a test in this repo cannot fail before or pass after a rule that no Inspire code implements. No app or agent change, so no notebook regeneration and no UI build were needed.
Nothing created (no App, job, alert, dashboard, Genie space), nothing to delete. Live walk: NOT-WALKED (no UI or runtime behaviour).
Recommendation: close the row as Done in the rules repo, or move it out of the Inspire RC feature count.

DONE 6f5aee5db
