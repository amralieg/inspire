# walkmisc result (scratch/c76_walkmisc, base dev 82d019cfd)

Install: dev 82d019cfd built locally as v1.6.2-rc.9 (not published), installed through the workspace installer onto scratch App inspire-c76-walkmisc (serverless installer run 823043920112361, SUCCESS, 481 s, 209 asset files, errors: none). App RUNNING/ACTIVE. App-side gate (setup wizard skipped, served asset hash) was deferred by the install tool: a PAT gets 401 from the App.

R01 REQ-C65-006 BLOCKED no browser renderer is connected on this Arclet (browser_navigate: "no browser renderer is connected"): no screenshots, viewports or console check, no clicks. To walk: frontend/test/ui/c65Wk2.ui.test.mjs (run 91 "0 MVPs built", header go/inspire mark, run 93 value/saved columns); needs seeded runs 91 and 93.
R02 C70-DOCS-WSLIST-404 BLOCKED same reason; logic at app/frontend/src/lib/artifactFiles.js:162-173 and ResultsOverview.jsx:77-82. Needs a run with no docs folder.
R03 REQ-506 BLOCKED same reason; the ledger puts REQ-506 work on int/rc14 (b57c73b09), not in dev 82d019cfd; no Build MVP run started.

Tool notes (uncommitted local patches): build_assets.py wheel downloads from the firewalled public host were redirected to the internal PyPI proxy /packages path; npm needs npm_config_registry set to the internal npm proxy; rc_install.py got an optional inspire_schema setting because catalog creation failed (metastore limit on one workspace, no storage root on the other).
Not worked on: all three live walks.

BLOCKED no browser renderer connected for the live walks
