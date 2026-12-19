# mtrA result (merge train A), base origin/dev 9510676c2, merge tip 21d729ca93559e8eed329a543cc8f10a0b368bdf

## Per branch
- c98_c104w01r12sr10 MERGED (REQ-1471 REQ-179 REQ-192 REQ-197 REQ-210 REQ-214). One conflict in journey.mjs M02 row: took the branch side (uses discoverEndedWell, imported from mvpChecks.mjs).
- c98_c104w104r7 MERGED (REQ-1407 REQ-1442 REQ-AUD-02 REQ-AUD-03 REQ-AUD-04).
- c98_c104w110r11 MERGED, NO CONTENT TAKEN (REQ-BIG-01 REQ-E2E-01 REQ-UPG-01). Its only code, firstCalcUc in walkpick.mjs and journey.mjs, conflicts with dev's pickReviewRow (REQ-554) which does the same job with more tests; recorded with merge -s ours.
- c98_qupg01 MERGED, REPORT ONLY (REQ-UPG-01). Branch holds no code (fix already on dev 4b8715de2); its qupg01_result.md conflicts with dev's copy, so not taken. Overlaps c104w110r11 on REQ-UPG-01: neither adds code.
- c98_wk518c106r1 MERGED (REQ-518).
- c98_c104w09sr7 SKIPPED (REQ-1394 REQ-431 REQ-468 REQ-469 REQ-515 REQ-620 REQ-793): conflicts in lifecycle.mjs, lifecyclePlan.mjs, test/lifecyclePlan.test.mjs, test/test_submit_walk.py. Dev already has its own REQ-1394/REQ-800 versions (launchBody, followLaunch, firstUseCaseId, submitOnFreeUseCase); choosing between the two designs would be guessing intent. Needs a rebase by its owner.
- c98_c104w105r2 MERGED (REQ-311 REQ-568 REQ-AUD-05 REQ-AUD-06 REQ-AUD-07).
- c98_c104w47r4sr5 MERGED (REQ-597 REQ-756 REQ-758 REQ-764 REQ-765).
- c98_c104w63r5 MERGED (REQ-663 REQ-664 REQ-665 REQ-666 REQ-667).
- c98_c104w98r4 MERGED (REQ-594f REQ-594fgi REQ-594g REQ-594i).
SUPERSEDED-BY: none by the duplicate rule (no branch pair serves the same REQ with code, except REQ-UPG-01 above). No test assertion, threshold or expected value was changed by any merged hunk; none dropped. Row severity per hunk was not re-checked against the ledger: every merged hunk is a live-walk script or its test.

## Checks after merge
- bundle-agent-notebook.mjs: no diff. Both notebooks cmp-identical, 5872691 B each (under 6,000,000), identical to dev's; every code cell passes ast.parse.
- Embed check (app/agent, embed.py check): NOT RUN to completion: it needs npm run build and npm exits 127 on this Arclet (same fault as the REQ-1471 hold). No frontend, agent or shell file changed in this train (diff vs dev touches only app/scripts/live_walk and app/backend/test/walkNextGate.test.js), so the embedded shell is unchanged.
- Test files (node --test, raw pass/total, local):
  - backend/test/noCompanyNames.test.js 11/11
  - backend/test/walkNextGate.test.js 8/8
  - scripts/live_walk/test/mvpChecks.test.mjs 18/18
  - scripts/live_walk/test/walkaud07.test.mjs 4/4
  - walkpick.test.mjs and lifecyclePlan/submit_walk tests: not merged, not run.
- Failures also red on dev: none seen.

## Serverless proof
- py suite (my-uae): NOT SUBMITTED. The train touches no Python test file, so there is nothing to narrow with --files.
- backend suite (my-aws): NOT SUBMITTED. The serverless CI HOLD (D-G13-14) bans node suites on every profile until the REQ-1471 node fix is on dev. Prove on GitHub CI for scratch/c98_mtrA; the coordinator runs it.
- Run ids: none.

## D-33 cleanup
Created nothing on any workspace (no App, job, dashboard, folder).

DONE 21d729ca93559e8eed329a543cc8f10a0b368bdf
