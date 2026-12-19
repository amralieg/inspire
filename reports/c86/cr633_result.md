# cr633 result (REQ-633)

REQ-633 ON-DEV: status chip (running, deferred, cancelled, finished) and stats line were already on dev (23a1218c0, a78fcace2); live walks PASS earlier. On newest dev (4490d0130) test GR-5 1 in c29RunCard.ui.test.mjs was RED (16 pass / 1 fail): the REQ-096 change (e57b7bba6) made the value box say only "Not calculated" for deferred rows.
FIX: RunMetrics.jsx shows the state word (deferred, cancelled, failed) beside the Not calculated badge; running stays out (REQ-096 test keeps it). Single site: RunBoxes valueBox (closing grep: WAITING map is only used there). D-1: chose code change over editing either decided test.
TESTS (local, 3 files): c29RunCard + valueRunKinds + c44Gr5Race = 21 pass, 0 fail; noCompanyNames 11 pass; notebook cmp ok, bundle no diff, npm run build ok.
NOT-WALKED: no live walk (my-aws only, not run this session); the earlier walks cover the chip and stats.
APP d62c1b740
DONE 1837cdece
