# ft35 result (origin/dev ba73e79be, branch scratch/c98_ft35)
REQ-475 ON-DEV edc047d8f 72dbe6b75 69cc48893 (gateway models, formula line per driver); tests: backend/test/appModelsGateway.test.js + frontend/test/ui/valueFormulaLine.ui.test.mjs, 12/12 and 6/6 pass; not live-walked (a later walk builder does that)
REQ-476 ON-DEV d9df6bc36 edc047d8f c7cf85361 (every input counts, one hours_saved input, help per input, no "starting figure"); tests: valueDriversCount + valueDriversHelp (in the 12/12 run above), valueFormulaLine 6/6
REQ-477 NOT-CODE: a precedence and confirmation ask to the coordinator (CI slots, builder count, confirm REQ-469..476 received); nothing for a builder to build
REQ-478 ON-DEV 40afc297d b6a588435 b93a05eed f9086b803; tests: resultTableManaged + fx91NoSpText + fx69cGrantOrder 18/18, req478_managed_result_table_test.py 5/5, inspireSetup 16/16. Note: the row's "installer grants all" part is superseded by decided REQ-518 D6 (no MANAGE on a data catalog; test asserts it), left as decided
REQ-479 ON-DEV 11e34dd62 09f5438c6 b93a05eed (Build grants with the person's token, recipients named once); tests: appReadsByYou + implementIdentity + inspireImplement 140/140 pass. Same D6 note: no installer MANAGE on a data catalog
Checks: noCompanyNames 11/11, both notebook copies identical, bundle script leaves no diff. No code changed; no App, job, alert, dashboard or Genie space created.
DONE c6e3a25ff
