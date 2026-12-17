REQ-457 PASS ON-DEV 3136429b3 + 918d90b38; app/frontend/test/ui/buildWizardStandard.ui.test.mjs 10/10 pass (How-to-build first step, Standard 3 steps, Advanced keeps steps, measure settings asked in the value dialog); not live-walked (per brief)
REQ-457a PASS ON-DEV eb7a4a633 + 918d90b38; same test file, tests 1,2,3,9 (Standard default and highlighted, What/Look/Build, 1280x800 fit)
REQ-458 PASS ON-DEV d186f960e (test afb2e22ca); app/installer/test test_setup 140 OK, test_all_pick_unreadable_rights 2 OK, test_read_catalogs 30 OK
REQ-459 PASS ON-DEV 72a1c19d9 (route, helpers, card DBU line removed); app/frontend/test/ui/useCaseNoDbus.ui.test.mjs 1/1 pass (no DBU text, no usecase-dbus request); closing grep for system.billing|usecase-dbus|billing over backend installer frontend/src agent inspire_lib.py: only comments and unrelated keyword lists, no read and no grant
REQ-465 PASS ON-DEV c50dfa014 (test 0c744c461); app/frontend/test/ui/c24ExcelGroups.ui.test.mjs 6/6 pass (ID cell is a hyperlink to the use case in the App, id URL-encoded, plain text without an App address). Note: the old plan to move a notebook link to a Notebook column is moot, the xlsx has no notebook link today
Local runs: 17 UI tests pass, 172 installer tests pass, on origin/dev ba73e79be. No code change needed, no apps/jobs created (D-33: none to delete).
DONE eb18f20b1
