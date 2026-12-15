# fix593refusal (High C87-593A-REFUSAL, REQ-593a)

Root cause: `rowOf` in app/frontend/src/components/startWizard/CatalogGrid.jsx took `accessible = app === true || ...` without asking whether the person can read the row, so a table the person may only browse (`readable:false`) whose App probe was true showed Accessible and tickable. It is the only site that labels access (closing grep: `Accessible` appears once in frontend/src, line 186). Fix: the App probe counts only for a row the person can read; the access request goes to the person when the App already reads it; an unreadable table row says "No access · Ask <owner> for SELECT." (wrapped, not clipped at 1280).
Tests: extended `RC6-AUD-02` in frontend/test/ui/r593DataGrid.ui.test.mjs (fails on dev, passes on the fix) plus a guard in frontend/test/c38d02DataAccess.test.mjs (fails on dev, passes on the fix). Not run locally: full suites (coordinator runs CI).

R01 PASS build 5c8261d21 (fix/c89_fix593refusal), served asset index-CT3FhKEO.js = dist build, scratch App inspire-c89-fix593r on my-adp, walk identity (non-admin) opened Start New Discovery > Data > Let me choose > expanded catalog and schema; locked_vault shows "No access · Ask <owner> for SELECT. Request", no checkbox, not Accessible; readable_orders tickable; 1440x900 and 1280x800, console/page/4xx-5xx empty, run 24908340838591, shots R01_593a_refusal_desktop.png and _laptop.png (in the workspace walk folder, deleted at cleanup). Earlier runs: 736385235443806 (walk script missed Get Started click), 875613987829165 (PASS but ask text clipped at 1280, fixed).

Cleanup (D-33): deleted App inspire-c89-fix593r, workspace install and walk folder, schemas amrali_semunity.c89_fix593r_walk and vibe_dryrun_smoke_v2.inspire_c89_fix593r. Grants I created were on the dropped schema or App only. Local folder /home/amr.ali/c89/fix593refusal remains for the coordinator.
Branches: scratch/c89_fix593refusal and fix/c89_fix593refusal.
DONE 5c8261d21
