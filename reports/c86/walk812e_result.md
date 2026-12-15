# walk812e result (REQ-812)

Fix: placeTags (app/frontend/src/lib/valueMapTags.js) reserved a 14 px high, 7.5 px per glyph box, but the rendered bold 12px <text> box is ~8.2 px per glyph and ~16.5 px high, 13 px above the baseline; adjacent labels therefore intersected in the DOM although the placer saw them as touching. The 146 px ring search also ran out of free spots in the dense low-score corner. Now: the reserved box matches the rendered text, the baseline is derived from it, and one distance-sorted grid over the whole chart follows the 4 near spots and 4 rings (no new retry loop, one function).
Test: app/frontend/test/c88Walk812eValueMapTags.test.mjs (3 cases: 1440x900-chart, 1280x800-chart, narrow chart). Fixture: the ~42 bubbles of the walk812d dense run read off its 1280x800 screenshot (the walk812d result file lists only the pair ids, not coordinates, so centres and radii are screenshot estimates, not the run's exact values). With rendered-text boxes it FAILS on fa81894cf (overlaps UC042/UC038 UC027/UC039 UC051/UC047 UC046/UC045 UC006/UC005) and PASSES on fad2b6340 (3/3).
Also green on fad2b6340: c84Fix812dValueMapCrowd, c47ValueMapUcIds, req511ValueMap (7/7); noCompanyNames 9/9; notebook cmp ok; bundle-agent-notebook no diff; npm run build ok (dist committed).

REQ-812_desktop BLOCKED live walk not run: no scratch install possible from this Arclet (see below)
REQ-812_laptop BLOCKED live walk not run: no scratch install possible from this Arclet (see below)

Blocker: the installer needs release assets built for this commit (rc.6 assets do not carry the notebook builds that inspire_lib.py pins: "run build_assets.py again from this commit"). build_assets.py needs pypi.org, which the Arca egress firewall blocks (psycopg metadata fetch failed 8 times); the npm registry is blocked too (frontend/backend node_modules were copied from sibling clones with identical lockfiles). The only other path is the CI workflow release-build on a branch rc/build-v1.6.2-rc.N, which publishes a public pre-release on the GitHub repo and takes longer than this brief's budget; I did not trigger it (outward-facing).
Next step for whoever continues: either run the rc/build-* CI workflow for fad2b6340 (or a descendant) and install that release with local_files mode on my-gcp, or run build_assets.py on a host with a Python package proxy. Then rewalk with app/scripts/live_walk/walk812d.mjs (profile my-gcp, same session as walk812d needs its copied session rows restored: schema c78_walkdev.c87_walk812d was dropped by walk812d cleanup).

CLEANUP D-33: no App, job, alert, dashboard or Genie space was created. Local walk folders (c86/walk812e) NOT removed: an earlier rm was denied by the safety check; left for the coordinator.
Added: src +10/-8 (valueMapTags.js), tests +38.
NOT worked on: live install and walk; other rows.
BLOCKED live walk needs assets built for fad2b6340 (pypi.org and npm blocked on this Arclet)
