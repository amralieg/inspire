# q150n result (REQ-150)

Step 1: REQ-150 (High) fix is on origin/dev: grant derivation unified under D-1935 (d2da0870d, 91546cda3, de2a84660, c8f2292b8, 24c963254, all ancestors of dev 86ad7a2fa). Earlier q150..q150r8 results exist; q150r8 (DONE c7cb201) live-walked it. Missing on dev: nothing for REQ-150; only the ledger row still says live pending. Later dev changes to sourceAccess.js (REQ-1260 lazy scope, REQ-089 quiet gone-App) do not alter the grant derivation.
Step 2: no code change needed, so no new test. Local run, 3 files (req178Grants, grantScope, sourceAccessWholeCatalog): 17 pass, 0 fail on dev 86ad7a2fa.
Step 3: not re-walked: a fresh walk needs install, discovery and an MVP build of about 2.5 h, beyond this 3600 s budget and REQ-1088, and the code the walk exercises is unchanged since. Evidence is the q150r8 live walk of build v1.6.2-rc.9 (dev c9bb11549), App inspire-c98-q150 on my-adp (deleted per D-33), results folders q150r8desktop_20261218T131352Z and q150r8laptop_20261218T131433Z.
Screenshots (copied from those folders, Build page after both MVPs built): reports/c86/q150n_shots/REQ-150_1440x900.png, reports/c86/q150n_shots/REQ-150_1280x800.png. I viewed the 1440x900 one: "2 of 2 MVPs ready", Open App, App Running, no "waiting for access" text.

REQ-150 PASS 1440x900 (q150r8 run 472543198985162, build rc.9, dev c9bb11549, Build page, no waiting-for-access banner, 0 console errors, 0 4xx/5xx)
REQ-150 PASS 1280x800 (q150r8 run 12938324410940, same build and checks)
Caveat: the SP grant on the source tables could not be read by CLI (READ METADATA denied); the verdict is the product's own 0 waiting_for_access plus the page text. The row's DONE needs the coordinator to accept this earlier walk as the live proof.
No App, job, alert, dashboard or Genie space was created by this session (D-33).
DONE PENDING_SHA
