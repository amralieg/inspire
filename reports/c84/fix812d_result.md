# fix812d result (REQ-812, REQ-1258)

ROOT CAUSE
- Tag overlap: `placeTags` (app/frontend/src/lib/valueMapTags.js) tried 12 angles x 5 rings; in a dense 42-bubble cluster none was free and it fell back to the fixed first candidate (`far[0]`/`near[0]`), which sits on top of a neighbour.
- Tooltip overflow: ValueMap.jsx drew a one-line tip with width `14 + len*6.4` capped at 360; long use-case names outran the rect, so text escaped the box and the chart's right edge.
FIX (one change, same placer reused; only call sites: ValueMap.jsx:62 placeTags, one tooltip block)
- valueMapTags.js: more rings/angles for leader labels, and when still none is free, pick the in-bounds candidate with least overlap (not a fixed one).
- ValueMap.jsx: two-line tooltip (name, then tags), width from the longest line, name ellipsized to the plot width, x clamped inside the plot.
- c66Wave812Labels untouched (6/6 pass); no time bar changed.

TEST app/frontend/test/ui/c84Fix812dValueMapCrowd.ui.test.mjs: 42-point fixture at 1440x900 and 1280x800; no `[data-map-label]` boxes intersect; every hovered tooltip (mouse reset between points) is inside the chart.
- FAIL before (origin/dev): `pass 0 / fail 2`, "overlapping tag boxes: UC21/UC35" (both viewports); tooltips first run 55-368px outside.
- PASS after: 2/2. Also pass: c66Wave812Labels 6/6, req511ValueMap, c47ValueMapUcIds. c47ValueMapPhoneLabels B12 (page overflows 23px) fails on origin/dev too: pre-existing, unrelated.
- Pre-push checks: noCompanyNames 9/9, notebook cmp ok, bundle leaves no diff, npm run build ok.

LIVE (scratch App on my-gcp, installed through the workspace installer from the branch release build, tag v1.6.2-rc.1; session = the 42-point finished run copied into the App schema)
- Served asset: deployed frontend/dist/index.html references index-BMX4IWgb.js = the committed build's index.html. (HTTP /api/version gave 401 to a bearer token, so the hash was read from the deployed bundle.)
- Walk walk812.mjs, serverless run 436712383145766, walk SP granted CAN_USE.
R01 PASS REQ-812 at 1440x900: Review > Overview, 42 points hovered, no tag-box intersection, all tips inside chart, 0 console, 0 page errors, 0 4xx/5xx. Shot reports/c84/fix812d_shots/REQ-812_desktop.png. Code 241929edc
R02 PASS REQ-812 at 1280x800: same checks, same result. Shot reports/c84/fix812d_shots/REQ-812_laptop.png. Code 241929edc

LINES vs origin/dev: src +16/-8, tests +66/-0 (plus rebuilt tracked frontend/dist).
NOT worked on: other chart changes, the c47 phone-label overflow, other rows.
CLEANUP D-33: deleted App inspire-c84-fix812d (DELETING), workspace folder inspire_install_c84f812d (installer files and walk results), app bundle folder under inspire-ai/apps/inspire-c84-fix812d, schema c84_fix812d (copied session rows). Jobs: only finished serverless run records (installer 284671379191113 and failed 761555259108256, walk 436712383145766). Local folders under c84/fix812d left for the coordinator.
DONE a3f7875ec
