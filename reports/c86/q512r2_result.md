# q512 result (REQ-512)

Step 1: origin/dev 92c9a45ed already carries REQ-512 (row actions, sortable headers, bulk bar, wide frame later narrowed by REQ-520).
Evidence: db2b1d877 (sortable headers + aria-sort), a6d6e1cbf (reverse sort), 0b064bc60 (docs flag), 55e7791a5 (row layout test); tests frontend/test/ui/req512BulkActions, req512SortHeaders, req512FullWidth, req512WideAllPages, req520_wideLayout.
No code change needed. Live proof: build in progress (dry-run release v9.5.1-rc.5 from 92c9a45ed, profile my-aws).

(q512 build v1.6.2-rc.5 dry-run from 92c9a45ed done; install on my-aws re-run by q512r1)

REQ-512 PASS 92c9a45ed (dev code, build v1.6.2-rc.5 dry-run) scratch App inspire-c98-q512 on my-aws, installer run 561195106761961 SUCCESS; served bundle index-BWby2VSo.js = the build's tracked dist/index.html; walk walk512.mjs on finished run 1797611511049455349 at 1440x900 and 1280x800 (walk runs 1100610672917627 and 3rd walk run on same App, 0 console errors, 0 page errors, 0 4xx/5xx). Clicks: row 1 has Build MVP, Generate docs and Calculate value; each of the six headers (#, Use case, MVP, Docs, Score, Value) clicked: aria-sort ascending then descending, no other header marked; ticked rows 1 and 2: bulk bar shows Build MVP for 2, Calculate value for 2 (or its busy reason "A value run is going", the designed C4 state), Generate docs for 2. Screenshots reports/c86/q512r2_shots/REQ-512_1440x900.png and REQ-512_1280x800.png.
Notes: walk 1 picked an unfinished run (Live Preview has no bulk Build MVP by design, canImplement is false while isProgressive), so the walk now picks a finished run; the laptop row of walk 2 failed only on the busy label of Calculate value, which the walk now accepts. Walk script added: app/scripts/live_walk/walk512.mjs (read-only, starts no build, docs or value run). No product code changed; pre-push checks: noCompanyNames 11/11 pass, notebook cmp ok, bundle script leaves no diff.
D-33: deleted App inspire-c98-q512 (confirmed gone) and the three walk result folders under my walks folder; the installer's catalog schema and installer folder c98q512 were left (schema was created by the installer, no destructive step taken).
DONE 706eda1ac
