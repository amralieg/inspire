# c105ci3 result (REQ-1472), dev CI runs 50414267384 and 50414951957
BLOCKED c75UseCaseDocFiles "the overall rows still hide infographics (REQ-570)" test conflict: upg05OtherFiles (passes) requires a `_infograph_` file in the overall Infographics row, c75 requires none in any overall row, same naming and ids. No code satisfies both; needs an Opus ruling on which test is current (both tests unchanged).
BLOCKED c29RunCard "GR-5 1" stale expectation: REQ-096 (e57b7bba6) made waiting runs show a Not calculated badge in the value box; the test still wants /deferred/ there. Fixing code reverts REQ-096; fixing the test needs Opus approval.
BLOCKED app_shell "opening Genie shows the page top fact" passes locally in 11 s; CI failure was a 30 s wait under load (flake). The next run failed other tests instead (busy.test.mjs, pageFailure.test.mjs), also passing or failing by load.
BLOCKED w63Scale600 "REQ-806" a task ran 1129 ms against a 1000 ms limit on a 6x CPU throttle: load-dependent timing, borderline by 13%.
PENDING c47ValueMapPhoneLabels "C47-B12" page overflows 23px at 390px: reproducing.
