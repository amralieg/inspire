# walkscripts2 result (REQ-189, REQ-1085)
Scripts added (app/scripts/live_walk): walkrebuild.mjs (REQ-189-REBUILD), walkbuildmvp.mjs (REQ-189-BUILD-MVP), walkgenapp.mjs (REQ-189-GEN-APP), walkgenieapp.mjs (REQ-189-GENIE-APP), walkvibe.mjs (REQ-189-VIBE).
Shared code reused: rowwalk.mjs gained `--app-url`, `--vp`, `buildRoute`, `openFeatures`, `rag`; no helper copied.
Dry-run tests: test/walkrows189.test.mjs, run by frontend/test/liveWalkDryRun.test.mjs: 104 pass, 0 fail (38 REQ-189 tests: good fixture at 1440x900 and 1280x800, planted bad pages for each missing element or error alert, console error and page error give FAIL). noCompanyNames: 9 pass.
Not done: no live runs (coordinator dispatches). Selectors come from the frontend source (data-asset-tile, data-vibe-box, data-rebuild, data-genie-feed); live walks may need selector tuning.
Lines (src, tests): +99/-3 src (5 scripts, rowwalk, README), +54/-0 tests (walkrows189 test, dryRun helper).
DONE 293ace2a9b40ef9fbc99edc520c9bc2c6d7b04f7
