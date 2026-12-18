q483n REQ-483 (High): what is on dev vs missing
On dev (1f47cb151 line): Build never disabled by app read access, one-click grant with the person's permissions (buildNeverBlocked.ui.test.mjs, fx69cGrantOrder.test.js), wizard wording.
Missing on dev: the backend cause fix 1de768437 from branch scratch/c98_fix483 (fix483r14, DONE 3f97afd41). Every new App is shared with the group admins; the Build page read that group as a viewer needing USE/SELECT grants nobody can give, so the card stayed on "The App cannot read part of its data" after a complete build (q483r10 B06). q483r10 did not find this; it looked at the wrong fixture.
Fix: cherry-picked 1de768437 (app/backend/lib/inspireImplement.js, sourceAccess.js): grants asked only for grantees Unity Catalog knows (admins dropped, users = account users).
Test: app/backend/test/appReadsUser.test.js extended; without the fix 12 pass / 1 fail, with it 13 pass / 0 fail. noCompanyNames 11 pass; agent notebook cmp ok; bundle leaves no diff.
Live evidence (from fix483r14, a dry-run build of scratch/c98_fix483 containing exactly this commit, App on my-uae, MVP run 390167022430114 SUCCESS):
REQ-483-1280x800 PASS B01 Review list shows Build MVP; B04 Open MVP; B05 "2 of 2 MVPs ready", 2 Genie Agents, 2 Apps; no "cannot read" text, 0 console errors, 0 4xx/5xx; shots B0x_*_laptop_light.png (fix483r14 branch, local it/ only).
REQ-483-1440x900 NOT WALKED on the fixed build for B04-B06 (fix483r11 desktop reached B01-B03 PASS, then the desktop walk was dropped; that App and MVP were deleted under D-33). Not recorded as PASS.
B06 note: the "not green: Dashboard, Alert" FAIL is the E2E-01 walker expecting assets the default MVP never builds (implementWizard.js dashboard:false); decided tests mvpChecks.test.mjs unchanged. It is not a read error.
Scratch release wheels/assets built from this branch at it/ (out/); no App installed and nothing created on any workspace, so no D-33 cleanup owed.
