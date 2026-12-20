Finding so far: walk466.mjs targets the demo route; the demo refuses document generation by design (GenerateDocsDialog calls onReadOnly and closes; DemoNote shows the read-only text). REQ-466/503 need a real-session walk.
REQ-466 PASS real session 1797722436254758031 on App inspire-c98-wb23 (my-aws), run 260150566091171: D02_overall_make "3 files ready" (xlsx, pdf, pptx all done), D04_list lists saved files; walk 41 PASS 0 FAIL, no console/page errors, no 4xx/5xx; results+shots in the walks_c112d466r2 workspace folder. Not checked: served asset hash vs build, 1280x800 (walk used desktop/laptop/phone themes).
REQ-503 PASS same run: D03_single_make "5 files ready" (infographic pdf, docx, pptx, catalog pdf, xlsx); downloads saved dl_0..dl_10. Same caveats. Earlier demo-route failure was the demo's by-design read-only refusal, no product bug.
Cleanup: no App/job/alert/dashboard/Genie space created by this branch.
DONE 5868d7e98
