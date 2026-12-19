# g597 (REQ-597)
Step 1: origin/dev 8233d896f already satisfies the row. Fixes on dev: 3e3633ce4, 785dfad1b (A7 locked picker rows name the missing grant and who gives it), 269cca5d4, c9164ef66, 863448ef5 (A9 App named, A10 table owner named, SEC-01 grants grouped by schema).
Live proof already on dev: c104w11r4 (reports/c86/c104w11r4_result.md, commit 3b055444d), run 288163845574835 on my-gcp, build v1.6.2-rc.1 of c0272a6931ab, 1440x900 and 1280x800, console 0, 4xx/5xx 0, shots R01_593a_refusal_desktop.png and R01_593a_refusal_laptop.png. c0272a6931ab is an ancestor of origin/dev; the only change since in the files these fixes touch is StartWizard.jsx (a launchParams argument for REQ-171, unrelated to grants).
Unit proof on this checkout: node --test app/frontend/test/permissionCopy.test.mjs 10 pass, 0 fail (A7, A9, A10, SEC-01 cases).
Not re-walked: no new install. Not covered by any walk: the Permission Required dialog grouping (A9, SEC-01) is unit-tested only.
D-33: nothing created (no App, job, alert, dashboard, Genie space).
REQ-597 PASS 8233d896f live walk c104w11r4 run 288163845574835 (A7/A10 locked rows); A9/SEC-01 unit-tested only
DONE 8233d896f
