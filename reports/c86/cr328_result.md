# REQ-328 result (cr328d)

REQ-328 ALREADY-ON-DEV 6e18ce464 frontend named files: wizardOneDecision + wizardWhereLives + implementTower 64/64 pass; implementMvp + implementVibes + implementGreen 23/23; implementCannotGrant + implementWizardStick + start 22/22; wizardJourney + implementBuildHeader 9/9. Shell suite (app_shell/web, 227 files) 1533/1534 pass; the one failure, wheelPanels "mouse wheel scrolls the Genie conversation" (scrollTop 1132 !== 0 at 1024x700), passed 3/3 when rerun alone, so it is a load flake of the parallel run, not a REQ-328 regression. No code change; no REQ-328 commit exists on dev (grep empty), the ledger failures were on the older int2 head 0c7bca5b7 and no longer reproduce.
Existing tests cover each named behaviour, so no new test was added. Not covered by this row, still open: the wheelPanels flake under full-suite load (not fixed, recorded only).
Run locally on Arclet, node tests only; no serverless run, no App, no walk (NOT-WALKED, row needs none). Nothing created to clean up.
DONE 6e18ce464
