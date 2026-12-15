# fixw05links (REQ-1113)
Diagnosis: product bug in the classification (not the walk script, not an overlay). In run 464725585910396 the Classify step showed an EMPTY Included list; the catalog "samples" and its schema sat in Excluded, so "Include selected"/"Exclude selected" were disabled and Next stayed disabled (Next needs >= 2 tables in, classifyReady). The walk's click on a disabled Next timed out. Cause: backend/lib/scopeClassify.js let the model's technical/dev verdict drop a catalog, schema or table the person had explicitly picked (Let me choose), breaking "user input wins".
Fix: scopeClassify.js forces exact picks and the parents above a pick in (reason "Picked by you") when chosen. Closing grep: every verdict site (catalogVerdict, schemaVerdict, tableVerdict, leftOut) feeds the single post-pass before clean(); no other classify path exists (grep -n "chosen" backend/lib/scopeClassify.js).
Test: backend/test/c35Classify.test.js, 2 new tests (fails before: picked tables came back in:false; passes after). Gates: noCompanyNames 9/9, notebook cmp ok, bundle leaves no diff. d2ScopeClassify has 2 failures (T-587-UI-04, T-602-01) that also fail on origin/dev without my change.
No walk script change needed. No frontend change, so no UI test change.
Fix commit on branch scratch/c79_fixw05links (pushed).
W05_links BLOCKED no installed build with the fix: a scratch App needs a tag-pinned release built and published (outward-facing) and installed through the workspace installer; I did not publish a release. No serverless run submitted, no screenshots.
W06_filters BLOCKED behind W05 walk
W07_domains BLOCKED behind W05 walk
W08_review BLOCKED behind W05 walk
W09_launch BLOCKED behind W05 walk
Not worked on: the About-icon overlay, other docs rows, the 1280x800 rerun.
Next step for the walk: build and install this branch on a scratch App on my-adp, then run app/scripts/live_walk/submit_walk.py (from origin/scratch/c78_walk616h) with journey.mjs.
BLOCKED fix pushed, walk needs an installed build of this branch
