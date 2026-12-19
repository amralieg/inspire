# cr1260 result (REQ-1260)

REQ-1260 ALREADY-ON-DEV ea2e63f33, 2cebab94c, 1fb6bbf44 (all ancestors of origin/dev 43b998d47, all after the failed G21 walk on 2c76dbdb6): app/backend/test/preflightParity.test.js, 15 pass 0 fail (5 REQ-1260 tests: catalog-scope read skipped when sources read ok, must-keep unreadable-source scope read, stage overlap 1370 ms before / 771 ms after at 150 ms per call, per-stage timings reported, output stage 751 ms before / under 675 ms after); backend/test/noCompanyNames.test.js 11 pass 0 fail.
REQ-1260 LIVE-WALK NOT-WALKED: the 3060 ms cold-preflight bar was last measured live before these cuts (G21 desktop walk FAIL on 2c76dbdb6); no walk on the current dev build was run in this session (needs an installed build on my-aws and no App may be created; the stage timings in the preflight answer now show the critical path if the walk is still over the bar).
APP none: no code change, no new test needed (each cut already has a must-fail test).
DONE f5e2e4790
