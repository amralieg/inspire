REQ-406 ALREADY-ON-DEV 89c69dc31 (origin/dev tip; feature in 389370b46, 93b964d54, 6744a3559): Request access is the primary button on the one frontend PermissionRequired dialog (shared PermissionHost) and on the agent-shell PermissionDialog; it lands in the workspace Request for Access form via the Catalog Explorer link. Tests: app/backend/test/accessRequest.test.js + app/frontend/test/accessRequest.test.mjs + app/frontend/test/ui/optionalGrantDialog.ui.test.mjs = 31 tests, 31 pass, 0 fail (local node --test). Also covered, not run here (needs playwright browsers): app/agent/agent/app_shell/web/test/permissionDialog.test.mjs asserts one Request access button with and without a destination. No new test added: coverage exists. No code change, no agent or UI change, so no notebook or frontend rebuild.
REQ-406 live walk NOT-WALKED (dev-only change set; a live walk was not required for an already-merged fix and was not run).
Created assets (D-33): none.
Skipped: none.
DONE 077944987
