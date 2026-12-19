# merge14 result (REQ-1454, REQ-1462)

Base origin/dev fb6fad74e. Branch scratch/c98_merge14. 29 merged, 6 skipped, all 35 candidates ended DONE.

| branch | MERGED/SKIPPED | REQ ids |
|---|---|---|
| q353nr9 | MERGED 741831a4f | REQ-353 |
| q397 | MERGED ffacde25d | REQ-397,REQ-506 |
| q418n | SKIPPED (real conflict app/backend/lib/sourceAccess.js: dev already has a newer REQ-803 listedInfo/nativePolicied; intents not combinable) | REQ-418,REQ-599 |
| q427sr6 | MERGED a9c2991d9 | REQ-1396,REQ-427,REQ-459,REQ-593 |
| q432r3 | MERGED 91d48e33b | REQ-432,REQ-497 |
| q434nr6 | MERGED 06f9c6c6a | REQ-1427,REQ-434 |
| q435fr8 | MERGED d8c337211 | REQ-435,REQ-492,REQ-544 |
| q439r4 | MERGED 1d5fb8ceb | REQ-439 |
| q441ar6 | MERGED 0bf748473 | REQ-441 |
| q441r3 | MERGED de2ee07eb | REQ-441 |
| q442r5 | MERGED 26276bd49 | REQ-442 |
| q443r5 | MERGED dca08735e | REQ-443 |
| q444contractr5 | MERGED a517d26bb | REQ-444 |
| q449r1 | MERGED 28b704660 | REQ-449,REQ-472 |
| q450r4 | MERGED 4ac3ccdd9 | REQ-450,REQ-771 |
| q451r11 | MERGED ce990cd5d | REQ-451 |
| q457ar2 | MERGED 9e4f774b9 | REQ-457 |
| q474ns | MERGED 5c4260c71 | REQ-474 |
| q474r8 | SKIPPED (superseded: ancestor of later candidate q474ns) | REQ-474 |
| q475r5 | MERGED 7917c1b8d | REQ-475 |
| q476nr6 | MERGED afe39e767 | REQ-476 |
| q479r12 | SKIPPED (real conflict app/scripts/live_walk/lifecycle.mjs: dev rewrote imports, submit and L02 launch with different helpers) | REQ-479 |
| q481r2 | MERGED 391d78fef | REQ-481,REQ-609 |
| q483nsr7 | MERGED 467e68977 | REQ-483 |
| q483r10 | SKIPPED (real conflicts app/scripts/live_walk/mvp.mjs and test/walkmvpstart.test.mjs: dev has --no-app/REQ-514 wizard flow, branch has permission-dialog flow) | REQ-1088,REQ-131,REQ-483 |
| q484n | MERGED e8872f959 | REQ-484 |
| q484r7 | MERGED 2df54d4f3 | REQ-1427,REQ-484 |
| q512fr5 | MERGED ea5272919 | REQ-512 |
| q514r7 | SKIPPED (real conflicts app/scripts/live_walk/journey.mjs and test/walkpick.test.mjs: dev has REQ-669 expansions, branch has expandSchemaButton) | REQ-514 |
| q516noter1 | MERGED 476702636 | REQ-516,REQ-631 |
| q516r6 | SKIPPED (superseded: ancestor of later candidate q516r6rb) | REQ-516,REQ-806 |
| q516r6rb | MERGED 78641fd16 | REQ-1442,REQ-516 |
| q521fr2 | MERGED 7b7521331 | REQ-521 |
| q524 | MERGED 759b67c76 | REQ-524,REQ-631 |
| q526r4 | MERGED f9c52d0c0 | REQ-526 |

Generated files: embed write (rebuilt web) already current; bundle-agent-notebook leaves empty diff; frontend dist rebuilt and committed; both notebook copies cmp-identical, 5,870,686 B (<6,000,000); every code cell ast.parse clean in both copies.

Fix found by tests: walk524.mjs route "/#/" was not a hash the app resolves (decided test walkRoutes.test.mjs, REQ-575); route changed to "/" (landing, same page), test untouched; closing grep for route "/#/" in live_walk/*.mjs: no other site.

## Raw pass counts (node --test / unittest, final tree)

- agent/agent/app_shell/web/test/req397RecordPanel.test.mjs: ℹ tests 2 ℹ pass 2 ℹ fail 0 ℹ cancelled 0  rc=0
- backend/test/appReadsUser.test.js: ℹ tests 1 ℹ pass 0 ℹ fail 1 ℹ cancelled 0  rc=1
- backend/test/c44Units.test.js: ℹ tests 1 ℹ pass 0 ℹ fail 1 ℹ cancelled 0  rc=1
- backend/test/noCompanyNames.test.js: ℹ tests 11 ℹ pass 11 ℹ fail 0 ℹ cancelled 0  rc=0
- backend/test/startTotals.test.js: ℹ tests 8 ℹ pass 8 ℹ fail 0 ℹ cancelled 0  rc=0
- backend/test/useCaseAssets.test.js: ℹ tests 4 ℹ pass 4 ℹ fail 0 ℹ cancelled 0  rc=0
- backend/test/valueDriversCount.test.js: ℹ tests 4 ℹ pass 4 ℹ fail 0 ℹ cancelled 0  rc=0
- frontend/test/groupingOneValue.test.mjs: ℹ tests 5 ℹ pass 5 ℹ fail 0 ℹ cancelled 0  rc=0
- scripts/live_walk/test/mvpValueChecks.test.mjs: ℹ tests 2 ℹ pass 2 ℹ fail 0 ℹ cancelled 0  rc=0
- scripts/live_walk/test/test_submit_walk.py: Ran 1 test in 0.000s  FAILED (errors=1) rc=1
- scripts/live_walk/test/walk434.test.mjs: ℹ tests 1 ℹ pass 1 ℹ fail 0 ℹ cancelled 0  rc=0
- scripts/live_walk/test/walk435.test.mjs: ℹ tests 14 ℹ pass 14 ℹ fail 0 ℹ cancelled 0  rc=0
- scripts/live_walk/test/walk441a.test.mjs: ℹ tests 2 ℹ pass 2 ℹ fail 0 ℹ cancelled 0  rc=0
- scripts/live_walk/test/walk475.test.mjs: ℹ tests 1 ℹ pass 1 ℹ fail 0 ℹ cancelled 0  rc=0
- scripts/live_walk/test/walk512f.test.mjs: ℹ tests 9 ℹ pass 8 ℹ fail 1 ℹ cancelled 0  rc=1
- scripts/live_walk/test/walk521.test.mjs: ℹ tests 9 ℹ pass 9 ℹ fail 0 ℹ cancelled 0  rc=0
- scripts/live_walk/test/walkRoutes.test.mjs: ℹ tests 124 ℹ pass 123 ℹ fail 1 ℹ cancelled 0  rc=1
- scripts/live_walk/test/walkvalueinputs.test.mjs: ℹ tests 4 ℹ pass 4 ℹ fail 0 ℹ cancelled 0  rc=0

Reruns on the final tree: backend/test/appReadsUser.test.js + c44Units.test.js after `npm ci` in app/backend: 14 tests, 14 pass, 0 fail (first run failed only for missing express); scripts/live_walk/test/test_submit_walk.py via unittest: 4 ran, OK; walk512f.test.mjs alone: 9 pass 0 fail (1 fail in the batch run was a 1500 ms click timeout under load); walkRoutes.test.mjs after the walk524 fix: 124 pass 0 fail.
Failures also red on dev: none (walkRoutes 101/101 and walk512f absent-or-green on origin/dev; both merge-run failures were caused by the merge or load, not dev).

Not done: live walks (a merge branch has no DONE row of its own; the coordinator runs full CI on serverless). No App, job, alert, dashboard or Genie space created. Temporary dev worktree removed.

DONE eddb097ebc971f08fef677f55a8ae0102995f864
