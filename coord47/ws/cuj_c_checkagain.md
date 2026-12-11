# C04_checkagain F09 (REQ-042; also REQ-037, REQ-041, REQ-418, REQ-131)
Lane lane/c47_cujc_checkagain tip c83d56935a12a4b84fe84f106dda6b345c43f01b (from integ31 10c97ed19).
REQ-042 ledger: "Check again must re-check and show the current state, not the stale refusal; no Build button beside a grant refusal". Same on integ31: SourceRefusal (ImplementWizard.jsx ~3388) had only Request Access; the existing Check again lived only on the Data step/build-page card (checkAgain ~1540, which reloads context and bumps grantRound, re-running preflight). No REQ or decided test contradicts.
Fix: SourceRefusal takes onCheck=checkAgain and shows APP_READS_CHECK ("Check again") at both footer sites (+4/-3 src lines, +1 import).
Fail-before (test-only 137923865, run 283791717985967): `✖ Check again on the source refusal re-runs the preflight and, once the owner granted, clears the refusal and offers Build (REQ-042) (13700ms)` rc=1
Pass-after (tip c83d56935), all SUCCESS: req042SourceRefusalCheckAgain run 418582865704750; neighbours buildRefusalNoButton 644185874883644, checkAgainAccess 667554987777651, grantThenCheckAgain 234726458675016, req042CheckAgainClears 352893241846546, buildRefusalUnchanged 783750579888835.
Not run: full frontend suite (integration only). Live walk not done.
