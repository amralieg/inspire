# srv6r8 result (continues srv6r7; row lines copied)
Profile: my-aws (python only). Dev 6e18ce464db62cb4fe9cdb0b2a4e1c4f8f5fd4f3. No App, job, alert, dashboard or Genie space created (D-33 nothing to delete). No new serverless run submitted by srv6r3.
REQ-317 PASS 13827170594901 my-aws 12 named files plus v161/v172/v198 globs 843/844 (843 passed, 1 skipped, 0 failed, 0 errors) dev 6e18ce464
REQ-333 PASS 818955274519428 my-aws 5 files 42/42 (0 failed, 0 errors) dev 6e18ce464
REQ-346 PASS 898925667112882 my-aws rc2_choice_guard_test.py 9/9 (0 failed, 0 errors) dev 6e18ce464
REQ-348 PASS 500585837015217 my-aws 9 files 957/957 (0 failed, 0 errors, 1 warning) dev 6e18ce464
REQ-374 PASS 11769434101239 my-aws v154_req357_value_facts_test.py 25/25 (0 failed, 0 errors) dev 6e18ce464
No App, job, alert, dashboard or Genie space created (D-33 nothing to delete).
REQ-338 PASS github-ci run 50542379900 (scratch/c98_srv6r6, srv6r7 narrowed ci.yml): backend node suite implementWizard+permissionWhyText+implementTrustNow 101/101 pass 0 fail; frontend browser suite 1-4 each ran access, buildStart, catalogPicker, drawerFocus, grantThenCheckAgain, implementFeedback, implementTower, userAppReads, wizardFold 106/106 pass 0 fail; app_shell web suite 1-4/4 success (access.test.mjs). The 13 files all pass.
Run 50542379900 other failures are outside REQ-338 files and not worked here: frontend unit 2/6,3/6,6/6 (saveButtonWhy.test.mjs 'L6c no small-text' and 'every SaveButton with a disabled rule names the reason'; liveWalkDryRun.test.mjs timeout), python unit 9/10, notebook/size/embed/leak checks, release gate.
ci.yml reverted to the srv6r5 copy (identical to dev). No App, job, alert, dashboard or Genie space created (D-33 nothing to delete). No serverless run submitted.
DONE 0e1a6f18f
