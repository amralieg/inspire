REQ-632 NOT-WALKABLE 327664c63 origin/dev already satisfies the row; no code change. Landed in 4c332b368 (fail-first test), f84dff0a1 (feature), 69842dcf8 (merge), e75ce5fde (test sync). Run-level Download menu (Catalog xlsx, Strategy pdf, Strategy pptx, via generateDocs) is mounted at the Runs row (ChoosePage.jsx:664) and the run header (RunHeader.jsx:85).
Tests run by me on dev 327664c63 (local node, deps via npm ci): test/gr4RunDownload.test.mjs 4 pass 0 fail; test/ui/gr4RunDownload.ui.test.mjs 7 pass 0 fail. Closes the proof gap named in q632.
NOT-WALKABLE reason: the menu renders only on a completed run with inspireDatabase and warehouseId; a fresh scratch install has none and a discovery run is outside this brief. No install, no App, no job created (nothing to delete under D-33). GitHub CI on dev 327664c63 (run 50461834815) was still pending.
Lines added/removed: src 0/0, tests 0/0. Not worked: live walk at 1440x900 / 1280x800.
DONE 327664c63
