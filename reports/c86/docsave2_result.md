C86-DOCSAVE-FOLDER PASS fix commit ae3b29e2ff on fix/c91_docsave2 (from origin/dev); d00DocsSave.test.js 2 pass with fix, new test fails with the route reverted (1 pass 1 fail); noCompanyNames 9 pass. No live walk (non-goal).
Root cause: app/backend/implementRoutes.js docs/save (~line 3958, added in f77320796a REQ-621) awaited the folder create (workspace/mkdirs, fs/directories) and dropped the answer. Upstream cause: dbFetch (server.js:380) returns the raw Response and never throws on 4xx/5xx, so an un-checked call is silently ignored; the import then 404s on the missing parent.
Closing grep: mkdirs and fs/directories occur only at this one site in app/backend/*.js. Lines: +17/-7 src, +21 test, +1 test support.
DONE ae3b29e2ff
