# walk812d result (REQ-812)

Finding: dev has no fix for the value map clip and overlap. fix/c84_fix812d held one (241929ed, fail-first test for 42 points) but was never merged; it is applied here on fix/c87_walk812d (commit 07945446). Fail-first test c84Fix812dValueMapCrowd: 0/2 on dev ("overlapping tag boxes: UC21/UC35"), 2/2 with the fix. noCompanyNames 9/9, notebook cmp ok, npm run build ok.

Install: scratch App from a release built from this branch (v1.6.2-rc.1 files, local_files mode), wizard skipped (/api/defaults envSkipsSetupWizard true), served asset index-BMX4IWgb.js = built dist/index.html. Installer run 451528568693370 (first try 709565918001784 failed: settings file name). Walk run 907450917026300, walk script app/scripts/live_walk/walk812d.mjs (new), a finished run with about 50 valued use cases.

REQ-812_desktop FAIL 1440x900: bubble area proportional PASS, tooltips inside chart and viewport PASS (all points hovered), 0 console/page/4xx-5xx, but tag boxes still intersect (2 pairs: UC005/UC008 UC029/UC035). Shot reports/c86/walk812d_shots/REQ-812_desktop.png
REQ-812_laptop FAIL 1280x800: same passes; tag boxes intersect (5 pairs: UC005/UC008 UC009/UC017 UC012/UC019 UC029/UC035 UC047/UC048). Shot reports/c86/walk812d_shots/REQ-812_laptop.png

Root cause left: the c84 placer fixture (42 points) is less dense than a real run; placeTags still falls back to an overlapping candidate. Next: extend the test fixture with these coordinates, then fix placeTags (valueMapTags.js).

CLEANUP D-33: deleted App inspire-c87-walk812d, workspace folder inspire_install_c87w812d (installer, assets, walk results), app bundle folder inspire-ai/apps/inspire-c87-walk812d, schema c78_walkdev.c87_walk812d (copied session rows). Only finished serverless run records remain. Local folders c86/walk812d left.
Added: src +16/-8 (from c84), tests +66, walk script ~60 (no dry-run test yet).
NOT worked on: other rows; the placer fix for the dense real run.
BLOCKED real-run overlap remains after the c84 fix; walk812d.mjs has no fixture dry-run test
